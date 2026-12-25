import { AudioLines } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/Button';
import { FullScreenLoader } from '@/components/FullScreenLoader';
import { Spinner } from '@/components/Spinner';
import { useAuth } from './useAuth';

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { status, signIn } = useAuth();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <FullScreenLoader />;
  if (status !== 'signedOut') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />;
  }

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden p-6">
      <GateWave />
      <div className="relative grid w-full max-w-85 justify-items-center gap-3 text-center">
        <AudioLines className="size-8.5 text-accent" aria-hidden />
        <h1 className="text-[2.75rem] leading-tight tracking-[-0.04em] md:text-[3.5rem]">Strum</h1>
        <p className="mb-3 text-base text-muted">Your music, for you and your friends.</p>
        <Button
          variant="secondary"
          onClick={() => void handleSignIn()}
          disabled={busy}
          className="h-12! w-full bg-surface text-[0.9375rem]"
        >
          {busy ? <Spinner className="size-5" label="Signing in" /> : <GoogleLogo />}
          Continue with Google
        </Button>
        <p className="text-xs text-muted">Invite-only. Ask the owner to add your email.</p>
      </div>
    </main>
  );
}

const GATE_BARS = Array.from({ length: 150 }, (_, i) => {
  const swell = Math.abs(Math.sin(i * 0.1 + 2) * 0.6 + Math.sin(i * 0.031) * 0.4);
  const jitter = 0.7 + 0.3 * Math.abs(Math.sin(i * 12.9898));
  return Math.max(3, (0.18 + 0.82 * swell) * jitter * 100);
});

/** A waveform along the bottom of the page, for looks. */
function GateWave() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 200"
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 h-[34%] w-full text-accent opacity-28"
    >
      <path
        d={GATE_BARS.map((h, i) => `M${i * 4 + 2} ${100 - h}v${h * 2}`).join('')}
        stroke="currentColor"
        strokeWidth="2.4"
      />
    </svg>
  );
}
