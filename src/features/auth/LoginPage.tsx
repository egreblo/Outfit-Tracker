import { useState, type FormEvent } from 'react';
import { useAuthActions } from '@/queries';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/Field';
import { Page } from '@/ui/Page';

/** Hrvatski prijevod najčešćih grešaka prijave (Supabase ih vraća na engleskom). */
function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('Invalid login credentials')) return 'Pogrešan e-mail ili lozinka.';
  if (message.includes('already registered')) return 'Račun s ovim e-mailom već postoji. Prijavi se.';
  if (message.includes('at least')) return 'Lozinka je prekratka (najmanje 6 znakova).';
  if (message.includes('Email not confirmed')) return 'E-mail još nije potvrđen. Provjeri pristiglu poštu.';
  return message;
}

export function LoginPage() {
  const { signIn, signUp } = useAuthActions();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else {
        const { needsEmailConfirmation } = await signUp(email.trim(), password);
        if (needsEmailConfirmation) setInfo('E-mail s poveznicom za potvrdu je poslan. Nakon potvrde se prijavi.');
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page withTabBar={false}>
      <div className="stack" style={{ '--gap': '6px', marginTop: 40 } as React.CSSProperties}>
        <h1 className="title-xl">Pametni ormar</h1>
        <p className="muted">Prati što stvarno nosiš i nosi više onoga što imaš.</p>
      </div>
      <form className="card stack" onSubmit={submit}>
        <h2 className="title-md">{mode === 'signin' ? 'Prijava' : 'Novi račun'}</h2>
        <TextField label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          label="Lozinka"
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p role="alert" style={{ color: 'var(--accent)', fontWeight: 600 }}>{error}</p>}
        {info && <p role="status" className="muted">{info}</p>}
        <Button type="submit" block disabled={busy}>
          {busy ? 'Trenutak…' : mode === 'signin' ? 'Prijavi se' : 'Stvori račun'}
        </Button>
        <Button variant="ghost" block onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
          {mode === 'signin' ? 'Nemaš račun? Registriraj se' : 'Već imaš račun? Prijavi se'}
        </Button>
      </form>
    </Page>
  );
}
