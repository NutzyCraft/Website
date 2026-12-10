// API Configuration
// Automatically switches between local backend (localhost/127.0.0.1) and production.
const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_CONFIG = {
  BASE_URL: IS_LOCAL_HOST
      ? 'http://localhost:8081'
      : 'https://nutzycraft-backend-f3be771b347a.herokuapp.com',

  // Clerk Configuration
  CLERK_PUBLISHABLE_KEY: IS_LOCAL_HOST
      ? 'pk_test_Y29ycmVjdC1zbmlwZS02Ny5jbGVyay5hY2NvdW50cy5kZXYk'
      : 'pk_live_Y2xlcmsubnV0enljcmFmdC5jb20k',
  CLERK_FRONTEND_API_URL: IS_LOCAL_HOST
      ? 'https://correct-snipe-67.clerk.accounts.dev'
      : 'https://clerk.nutzycraft.com'
};

// Shared HTML & URL sanitization utilities used across pages
window.escapeHtml = function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

window.safeExternalUrl = function safeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (e) {
    // Fall through to safe default
  }
  return '#';
};

// Export for use in other files
window.API_CONFIG = API_CONFIG;
