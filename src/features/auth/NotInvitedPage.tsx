import { MailX } from 'lucide-react';
import { Button } from '@/components/Button';
import { RedeemInviteForm } from '@/features/invites/RedeemInviteForm';
import { useAuth } from './useAuth';

export function NotInvitedPage() {
  const { user, signOut } = useAuth();

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="grid w-full max-w-85 justify-items-center gap-4 text-center">
        <MailX className="size-8.5 text-muted" aria-hidden />
        <div>
          <h1 className="text-[1.625rem]">You're not on the list</h1>
          <p className="mt-2 text-base text-pretty text-muted">
            Strum is invite-only.
            {user?.email && (
              <>
                {' '}
                <span className="font-medium break-all text-fg">{user.email}</span> hasn't been
                added yet.
              </>
            )}{' '}
            Enter an invite code from a friend, or sign in with a different Google account.
          </p>
        </div>
        <RedeemInviteForm />
        <Button variant="secondary" className="h-11! w-full" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </main>
  );
}
