/** Autentifikacija za demo način: uvijek "prijavljen" lokalni korisnik. */
import type { AuthService, Session } from '@/domain';

const DEMO_SESSION: Session = { userId: 'demo', email: 'demo@lokalno' };

export function createDemoAuth(): AuthService {
  return {
    async getSession() {
      return DEMO_SESSION;
    },
    onChange() {
      return () => {};
    },
    async signIn() {},
    async signUp() {
      return { needsEmailConfirmation: false };
    },
    async signOut() {},
  };
}
