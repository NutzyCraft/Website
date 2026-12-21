import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CLERK_PUBLISHABLE_KEY } from '@/lib/config';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { NotifyProvider } from '@/context/NotifyContext';
import { AuthProvider } from '@/context/AuthContext';
import { PresenceProvider } from '@/context/PresenceContext';
import { App } from '@/App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

const CLERK_DARK_APPEARANCE = {
  variables: {
    colorBackground: '#29221d',
    colorInputBackground: '#201a16',
    colorText: '#e6dbd2',
    colorTextSecondary: '#bba99c',
    colorInputText: '#e6dbd2',
    colorPrimary: '#cfae92',
    colorNeutral: '#e6dbd2',
  },
};

function AppWithClerk() {
  const { theme } = useTheme();
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      afterSignOutUrl="/"
      appearance={theme === 'dark' ? CLERK_DARK_APPEARANCE : undefined}
    >
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <NotifyProvider>
            <AuthProvider>
              <PresenceProvider>
                <App />
              </PresenceProvider>
            </AuthProvider>
          </NotifyProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <AppWithClerk />
    </ThemeProvider>
  </React.StrictMode>,
);
