/**
 * React kontekst koji ekranima daje "portove" (baza, prognoza, ML…).
 * Ekrani nikad ne uvoze Supabase ili Dexie — samo traže `useServices()`.
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { Services } from '@/domain';

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices se mora koristiti unutar <ServicesProvider>.');
  return services;
}
