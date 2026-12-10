const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ??
  (isLocalHost ? 'http://localhost:8081' : 'https://nutzycraft-backend-f3be771b347a.herokuapp.com');

export const CLERK_PUBLISHABLE_KEY: string =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ??
  (isLocalHost
    ? 'pk_test_Y29ycmVjdC1zbmlwZS02Ny5jbGVyay5hY2NvdW50cy5kZXYk'
    : 'pk_live_Y2xlcmsubnV0enljcmFmdC5jb20k');
