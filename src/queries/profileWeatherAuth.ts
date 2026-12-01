/** Kuke za profil, prognozu i prijavu. */
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Profile, Session } from '@/domain';
import { keys } from './keys';
import { useServices } from './services';

export function useProfile() {
  const { profile } = useServices();
  return useQuery({ queryKey: keys.profile, queryFn: () => profile.get() });
}

export function useSaveProfile() {
  const { profile } = useServices();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Profile>) => profile.save(patch),
    onSuccess: (saved) => {
      client.setQueryData(keys.profile, saved);
    },
  });
}

/** Prognoza za grad iz profila. Osvježava se najviše svakih 20 minuta. */
export function useWeather(profile: Profile | undefined) {
  const { weather } = useServices();
  const lat = profile?.latitude ?? null;
  const lon = profile?.longitude ?? null;
  return useQuery({
    queryKey: keys.weather(lat, lon),
    queryFn: () => weather.forecast(lat as number, lon as number),
    enabled: lat !== null && lon !== null,
    staleTime: 20 * 60 * 1000,
    retry: 1,
  });
}

/** Trenutna sesija (null = odjavljen). `loading` je true dok se još provjerava. */
export function useAuthSession(): { session: Session | null; loading: boolean } {
  const { auth } = useServices();
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: true });
  useEffect(() => {
    let active = true;
    void auth.getSession().then((session) => {
      if (active) setState({ session, loading: false });
    });
    const unsubscribe = auth.onChange((session) => {
      if (active) setState({ session, loading: false });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth]);
  return state;
}

export function useAuthActions() {
  const { auth } = useServices();
  const client = useQueryClient();
  return {
    signIn: (email: string, password: string) => auth.signIn(email, password),
    signUp: (email: string, password: string) => auth.signUp(email, password),
    signOut: async () => {
      await auth.signOut();
      client.clear(); // obriši keširane podatke prethodnog korisnika
    },
  };
}
