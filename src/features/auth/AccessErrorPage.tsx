import { WifiOff } from 'lucide-react';
import { Button } from '@/components/Button';
import { useAuth } from './useAuth';

/** Shown when the allowlist check itself failed (offline, Firestore unreachable). */
export function AccessErrorPage() {
  const { retry, signOut } = useAuth();

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="grid w-full max-w-85 justify-items-center gap-4 text-center">
        <WifiOff className="size-8.5 text-muted" aria-hidden />
        <div>
          <h1 className="text-[1.625rem]">Couldn't reach Strum</h1>
          <p className="mt-2 text-base text-pretty text-muted">
            Check your connection and try again.
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={retry}>Try again</Button>
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </main>
  );
}
