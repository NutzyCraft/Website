import { Navigate, useLocation } from 'react-router-dom';

interface LegacyRedirectProps {
  to: string;
}

/**
 * Preserves query strings and URL hashes when redirecting legacy *.html or old clean URLs.
 */
export function LegacyRedirect({ to }: LegacyRedirectProps) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}
