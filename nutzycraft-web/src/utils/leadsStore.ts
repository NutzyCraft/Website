export type LeadStatus = 'New' | 'Contacted' | 'Won';

export interface ProjectLead {
  id: string;
  submittedAt: string;
  name: string;
  contact: string;
  service: string;
  budget: string;
  brief: string;
  status: LeadStatus;
  syncedToSheet: boolean;
  savedToCsv: boolean;
}

export interface NewLeadInput {
  name: string;
  contact: string;
  service: string;
  budget: string;
  brief: string;
}

const LEADS_STORAGE_KEY = 'nutzycraft_project_leads_v1';
const SHEETS_WEBHOOK_STORAGE_KEY = 'nutzycraft_google_sheets_webhook_v1';
const LEADS_CHANGE_EVENT = 'nutzycraft:leads-changed';

export const GOOGLE_APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'ID', 'Submitted At', 'Name', 'Email / WhatsApp',
      'Service', 'Budget', 'Project Brief', 'Status'
    ]);
  }
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.id || '',
    data.submittedAt || new Date().toISOString(),
    data.name || '',
    data.contact || '',
    data.service || '',
    data.budget || '',
    data.brief || '',
    data.status || 'New'
  ]);
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

function notifyLeadsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LEADS_CHANGE_EVENT));
  }
}

export function subscribeLeadsChanged(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(LEADS_CHANGE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(LEADS_CHANGE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function getGoogleSheetsWebhookUrl(): string {
  const envUrl = (import.meta.env.VITE_GOOGLE_SHEETS_WEBHOOK_URL as string | undefined)?.trim();
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(SHEETS_WEBHOOK_STORAGE_KEY)?.trim();
    if (saved) return saved;
  }
  return envUrl || '';
}

export function setGoogleSheetsWebhookUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (trimmed) {
    window.localStorage.setItem(SHEETS_WEBHOOK_STORAGE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(SHEETS_WEBHOOK_STORAGE_KEY);
  }
  notifyLeadsChanged();
}

export function readLocalLeads(): ProjectLead[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProjectLead[]) : [];
  } catch {
    return [];
  }
}

function writeLocalLeads(leads: ProjectLead[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads));
  } catch {
    // Ignore storage quota errors
  }
  notifyLeadsChanged();
}

export async function loadAllLeads(): Promise<{
  leads: ProjectLead[];
  csvAvailable: boolean;
}> {
  const localLeads = readLocalLeads();

  if (import.meta.env.DEV) {
    try {
      const res = await fetch('/__leads/list');
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; leads?: ProjectLead[] };
        if (data.ok && Array.isArray(data.leads)) {
          // Merge CSV rows with any browser-only rows (deduplicated by id, newest first)
          const byId = new Map<string, ProjectLead>();
          for (const item of localLeads) byId.set(item.id, item);
          for (const item of data.leads) byId.set(item.id, item);
          const merged = Array.from(byId.values()).sort((a, b) =>
            b.submittedAt.localeCompare(a.submittedAt),
          );
          writeLocalLeads(merged);
          return { leads: merged, csvAvailable: true };
        }
      }
    } catch {
      // Fallback to localStorage only
    }
  }

  return { leads: localLeads, csvAvailable: false };
}

async function postToGoogleSheet(lead: ProjectLead, webhookUrl: string): Promise<boolean> {
  if (!webhookUrl) return false;
  try {
    // Use text/plain to avoid CORS preflight failures on Google Apps Script Web Apps
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(lead),
    });
    return true;
  } catch {
    return false;
  }
}

export async function submitProjectLead(input: NewLeadInput): Promise<ProjectLead> {
  const now = new Date();
  const id = `NC-${now.getFullYear().toString().slice(-2)}${String(
    now.getMonth() + 1,
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(
    1000 + Math.random() * 9000,
  )}`;

  const lead: ProjectLead = {
    id,
    submittedAt: now.toISOString(),
    name: input.name.trim(),
    contact: input.contact.trim(),
    service: input.service.trim(),
    budget: input.budget.trim(),
    brief: input.brief.trim(),
    status: 'New',
    syncedToSheet: false,
    savedToCsv: false,
  };

  // 1. Sync to Google Sheets Web App if configured
  const webhookUrl = getGoogleSheetsWebhookUrl();
  if (webhookUrl) {
    lead.syncedToSheet = await postToGoogleSheet(lead, webhookUrl);
  }

  // 2. Append to local Excel-ready CSV file when running Vite dev server
  if (import.meta.env.DEV) {
    try {
      const res = await fetch('/__leads/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      });
      if (res.ok) {
        lead.savedToCsv = true;
      }
    } catch {
      lead.savedToCsv = false;
    }
  }

  // 3. Always persist in browser localStorage so leads are viewable right away
  const existing = readLocalLeads().filter((item) => item.id !== lead.id);
  writeLocalLeads([lead, ...existing]);

  return lead;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  const updated = readLocalLeads().map((item) =>
    item.id === id ? { ...item, status } : item,
  );
  writeLocalLeads(updated);

  if (import.meta.env.DEV) {
    try {
      await fetch('/__leads/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
    } catch {
      // Ignore dev-server sync error
    }
  }
}

export async function deleteLead(id: string): Promise<void> {
  const filtered = readLocalLeads().filter((item) => item.id !== id);
  writeLocalLeads(filtered);

  if (import.meta.env.DEV) {
    try {
      await fetch('/__leads/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {
      // Ignore dev-server sync error
    }
  }
}

export async function sendTestGoogleSheetRow(webhookUrl: string): Promise<boolean> {
  const testLead: ProjectLead = {
    id: `TEST-${Math.floor(1000 + Math.random() * 9000)}`,
    submittedAt: new Date().toISOString(),
    name: 'NutzyCraft Test Entry',
    contact: '+94 76 689 9735',
    service: 'Website',
    budget: 'Rs. 10k–35k (Website)',
    brief: 'Google Sheets connection test from NutzyCraft website.',
    status: 'New',
    syncedToSheet: true,
    savedToCsv: false,
  };
  return postToGoogleSheet(testLead, webhookUrl.trim());
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadLeadsAsExcelCsv(leads: ProjectLead[]): void {
  const headers = [
    'ID',
    'Submitted At',
    'Name',
    'Email / WhatsApp',
    'Service',
    'Budget',
    'Project Brief',
    'Status',
    'Google Sheet Synced',
  ];

  const rows = leads.map((lead) =>
    [
      lead.id,
      new Date(lead.submittedAt).toLocaleString(),
      lead.name,
      lead.contact,
      lead.service,
      lead.budget,
      lead.brief,
      lead.status,
      lead.syncedToSheet ? 'Yes' : 'No',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  // UTF-8 BOM ensures Microsoft Excel & Apple Numbers preserve Rs. / Unicode symbols cleanly
  const csvContent = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}\r\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `nutzycraft-leads-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
