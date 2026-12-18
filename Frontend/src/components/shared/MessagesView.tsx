import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Check, CheckCheck, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import { API_BASE_URL } from '../../lib/config';
import { apiFetch, avatarFallback, safeExternalUrl } from '../../lib/api';
import type { ConversationDTO, MessageResponse, PresenceResponse } from '../../types/api';

function formatLastSeen(secondsAgo: number | null): string {
  if (secondsAgo == null) return 'Offline';
  if (secondsAgo < 60) return 'Last seen just now';
  if (secondsAgo < 3600) return `Last seen ${Math.floor(secondsAgo / 60)}m ago`;
  if (secondsAgo < 86400) return `Last seen ${Math.floor(secondsAgo / 3600)}h ago`;
  return `Last seen ${Math.floor(secondsAgo / 86400)}d ago`;
}

function formatMsgTime(ts: string): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function useUserAvatar(userId: number | null | undefined, name: string) {
  return useQuery({
    queryKey: ['user-avatar', userId],
    queryFn: () => apiFetch<string>(`/api/users/${userId}/avatar`),
    enabled: Boolean(userId),
    staleTime: 300_000,
    placeholderData: avatarFallback(name),
  });
}

function AvatarImg({ userId, name, className }: { userId: number; name: string; className: string }) {
  const { data } = useUserAvatar(userId, name);
  const src = data ? safeExternalUrl(data) : avatarFallback(name);
  return <img src={src} alt={name} className={className} />;
}

export function MessagesView() {
  const [searchParams] = useSearchParams();
  const initialUserId = searchParams.get('userId');
  const initialName = searchParams.get('name');

  const { backendUser, clerkEmail, getToken } = useAuth();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const email = backendUser?.email || clerkEmail || '';

  const [selectedUserId, setSelectedUserId] = useState<number | null>(
    initialUserId ? Number(initialUserId) : null
  );
  const [selectedUserName, setSelectedUserName] = useState<string>(initialName || 'User');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const selectedIdRef = useRef<number | null>(selectedUserId);
  selectedIdRef.current = selectedUserId;

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiFetch<ConversationDTO[]>('/api/messages'),
    refetchInterval: 30_000,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['chat-history', selectedUserId],
    queryFn: () => apiFetch<MessageResponse[]>(`/api/messages/${selectedUserId}`),
    enabled: Boolean(selectedUserId),
    refetchInterval: 30_000,
  });

  const { data: presence } = useQuery({
    queryKey: ['user-presence', selectedUserId],
    queryFn: () => apiFetch<PresenceResponse>(`/api/users/${selectedUserId}/presence`),
    enabled: Boolean(selectedUserId),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (!selectedUserId) return;
    apiFetch<void>(`/api/messages/${selectedUserId}/read`, { method: 'POST' }).catch(() => {});
  }, [selectedUserId, messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedUserId]);

  useEffect(() => {
    let cancelled = false;
    let client: Client | null = null;
    let msgSub: StompSubscription | null = null;
    let receiptSub: StompSubscription | null = null;

    async function connect() {
      const token = await getToken();
      if (!token || cancelled) return;

      client = new Client({
        webSocketFactory: () => new SockJS(`${API_BASE_URL}/ws`),
        connectHeaders: { Authorization: `Bearer ${token}` },
        reconnectDelay: 5000,
        onConnect: () => {
          msgSub = client?.subscribe('/user/queue/messages', (frame) => {
            const msg = JSON.parse(frame.body) as MessageResponse;
            const otherId = msg.sender.email === email ? msg.receiverId : msg.sender.id;

            queryClient.setQueryData<MessageResponse[]>(['chat-history', otherId], (prev = []) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            queryClient.invalidateQueries({ queryKey: ['conversations'] });

            if (msg.sender.email !== email) {
              queryClient.invalidateQueries({ queryKey: ['notifications'] });
            }

            if (selectedIdRef.current === otherId && msg.sender.email !== email) {
              apiFetch<void>(`/api/messages/${otherId}/read`, { method: 'POST' }).catch(() => {});
            }
          }) ?? null;

          receiptSub = client?.subscribe('/user/queue/read-receipts', (frame) => {
            const payload = JSON.parse(frame.body) as { readerId?: number };
            if (selectedIdRef.current && Number(payload.readerId) === selectedIdRef.current) {
              queryClient.invalidateQueries({ queryKey: ['chat-history', selectedIdRef.current] });
            }
          }) ?? null;
        },
      });
      client.activate();
    }

    connect();
    return () => {
      cancelled = true;
      msgSub?.unsubscribe();
      receiptSub?.unsubscribe();
      client?.deactivate();
    };
  }, [email, getToken, queryClient]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      await notify.alert('Please select a conversation first.', 'warning');
      return;
    }
    const content = draft.trim();
    if (!content || sending) return;
    setDraft('');
    setSending(true);
    try {
      const sent = await apiFetch<MessageResponse>('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ receiverId: selectedUserId, content }),
      });
      queryClient.setQueryData<MessageResponse[]>(['chat-history', selectedUserId], (prev = []) => {
        if (prev.some((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      setDraft(content);
      await notify.alert(err instanceof Error ? err.message : 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="glass-card grid h-[calc(100vh-190px)] min-h-[500px] grid-cols-1 overflow-hidden md:grid-cols-[320px_1fr]">
      {/* Conversations List */}
      <div className="flex flex-col border-b border-stone-200/70 bg-white/70 md:border-r md:border-b-0">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="font-heading text-lg font-extrabold">Conversations</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-text-muted">No messages yet.</div>
          ) : (
            conversations.map((c) => {
              const active = selectedUserId === c.userId;
              return (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => {
                    setSelectedUserId(c.userId);
                    setSelectedUserName(c.name);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3.5 border-b border-stone-100 px-5 py-3.5 text-left transition ${
                    active ? 'bg-sky-50' : 'hover:bg-stone-50'
                  }`}
                >
                  <AvatarImg userId={c.userId} name={c.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-text-main">{c.name}</span>
                      <span className="shrink-0 text-xs text-stone-400">{formatMsgTime(c.lastMessageTime)}</span>
                    </div>
                    <p className="truncate text-xs text-text-muted">{c.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Pane */}
      <div className="flex min-h-0 flex-col bg-[#fffdfb]">
        {selectedUserId ? (
          <>
            <div className="flex items-center gap-3.5 border-b border-stone-100 bg-white px-6 py-4">
              <AvatarImg
                userId={selectedUserId}
                name={selectedUserName}
                className="h-10 w-10 rounded-full object-cover"
              />
              <div>
                <div className="font-heading font-bold text-text-main">{selectedUserName}</div>
                <div className={`text-xs font-semibold ${presence?.online ? 'text-emerald-600' : 'text-stone-400'}`}>
                  {presence?.online ? 'Online' : formatLastSeen(presence?.lastSeenSecondsAgo ?? null)}
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {messages.map((msg) => {
                const isMine = msg.sender.email === email;
                return (
                  <div key={msg.id} className={`flex items-end gap-2.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
                    {!isMine && (
                      <AvatarImg
                        userId={msg.sender.id}
                        name={msg.sender.fullName}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                    )}
                    <div
                      className={`max-w-[72%] px-4 py-3 text-sm shadow-xs ${
                        isMine
                          ? 'rounded-2xl rounded-br-xs bg-primary text-white'
                          : 'rounded-2xl rounded-bl-xs border border-stone-200 bg-white text-text-main'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      <div className="mt-1 flex items-center justify-end gap-1 text-[11px] opacity-80">
                        <span>{formatMsgTime(msg.timestamp)}</span>
                        {isMine &&
                          (msg.read ? (
                            <CheckCheck className="h-3.5 w-3.5 text-sky-200" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="flex items-center gap-3 border-t border-stone-100 bg-white p-4">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 rounded-full border border-stone-200 px-5 py-2.5 text-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-text-muted">
            Select a conversation from the left to start messaging.
          </div>
        )}
      </div>
    </div>
  );
}
