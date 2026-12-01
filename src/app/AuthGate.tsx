import type { ReactNode } from 'react';
import { useAuthSession } from '@/queries';
import { Spinner } from '@/ui/Page';
import { LoginPage } from '@/features/auth/LoginPage';

/** Pušta dalje samo prijavljene korisnike (u demo načinu je uvijek "prijavljen"). */
export function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuthSession();
  if (loading) return <Spinner />;
  if (!session) return <LoginPage />;
  return <>{children}</>;
}
