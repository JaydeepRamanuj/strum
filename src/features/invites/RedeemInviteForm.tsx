import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fieldStyles';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { friendlyError } from '@/lib/errors';
import { redeemInvite } from './inviteApi';

/** On the "not on the list" screen: enter an invite code to join. */
export function RedeemInviteForm() {
  const { user, retry } = useAuth();
  const email = user?.email ?? null;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!email) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await redeemInvite(email, code);
      toast.success("You're in!");
      retry();
    } catch (err) {
      setError(friendlyError(err, "Couldn't use that code. Check your connection and try again."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-left text-xs text-muted">Have an invite code?</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="ABCD-EFGH-JKLM"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          className={`${inputClass} h-12! text-center text-[1.0625rem]! tracking-widest uppercase placeholder:normal-case`}
        />
      </label>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11! w-full" disabled={busy || code.trim() === ''}>
        {busy ? 'Checking…' : 'Join Strum'}
      </Button>
    </form>
  );
}
