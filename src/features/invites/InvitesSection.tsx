import { Copy } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { ConfirmModal } from '@/components/ConfirmModal';
import { inputClass, labelClass } from '@/components/fieldStyles';
import { Select } from '@/components/Select';
import { SettingsSection } from '@/features/settings/SettingsSection';
import { toast } from '@/components/toastStore';
import { friendlyError } from '@/lib/errors';
import type { Invite } from '@/types/invite';
import { createInvite, revokeInvite } from './inviteApi';
import { formatInviteCode } from './inviteCode';
import { inviteProblem } from './inviteRules';
import { useInvites } from './useInvitesAndFriends';

const USES = [1, 5, 10] as const;
const DAYS = [1, 7, 30] as const;

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function statusOf(invite: Invite, nowMs: number): string {
  const problem = inviteProblem(
    {
      expiresAtMs: invite.expiresAt.toMillis(),
      uses: invite.uses,
      maxUses: invite.maxUses,
    },
    nowMs,
  );
  if (problem === null) {
    return `${invite.uses} of ${invite.maxUses} used · expires ${formatDate(invite.expiresAt.toMillis())}`;
  }
  return problem.includes('expired') ? 'Expired' : 'Used up';
}

/** Admin tool: create invite codes, copy them, see their status, and revoke them. */
export function InvitesSection({ adminEmail }: { adminEmail: string }) {
  const { items: invites, error } = useInvites(true);
  // Captured once per mount; fine for showing expiry dates.
  const [now] = useState(() => Date.now());
  const [note, setNote] = useState('');
  const [maxUses, setMaxUses] = useState<number>(1);
  const [days, setDays] = useState<number>(7);
  const [busy, setBusy] = useState(false);
  const [latest, setLatest] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<Invite | null>(null);

  const sorted = useMemo(
    () =>
      [...invites].sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
    [invites],
  );

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const code = await createInvite(adminEmail, { note, maxUses, days });
      setLatest(code);
      setNote('');
      toast.success('Invite created');
    } catch (err) {
      toast.error(
        friendlyError(err, "Couldn't create the invite. Check your connection and try again."),
      );
    } finally {
      setBusy(false);
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(formatInviteCode(code));
      toast.success('Invite code copied');
    } catch {
      toast.error("Couldn't copy. Select the code and copy it by hand.");
    }
  };

  return (
    <SettingsSection
      title="Invites"
      description="Create a code and send it to a friend. They enter it on the sign-in screen and get access straight away."
    >
      <form onSubmit={create} className="flex flex-wrap items-end gap-2 pb-4">
        <label className="min-w-0 flex-[1_1_12rem]">
          <span className={labelClass}>Who is it for? (optional)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={100}
            placeholder="e.g. Rahul"
            className={inputClass}
          />
        </label>
        <div className="flex-[1_1_7rem]">
          <span className={labelClass}>Uses</span>
          <Select
            label="Uses"
            className="w-full"
            value={maxUses}
            onChange={setMaxUses}
            options={USES.map((n) => ({ value: n, label: n === 1 ? '1 person' : `Up to ${n}` }))}
          />
        </div>
        <div className="flex-[1_1_6rem]">
          <span className={labelClass}>Valid for</span>
          <Select
            label="Valid for"
            className="w-full"
            value={days}
            onChange={setDays}
            options={DAYS.map((d) => ({ value: d, label: d === 1 ? '1 day' : `${d} days` }))}
          />
        </div>
        <Button type="submit" disabled={busy}>
          Create invite
        </Button>
      </form>

      {latest && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border bg-tint p-4">
          <div>
            <p className="text-xs text-muted">New invite code</p>
            <p className="text-2xl font-semibold tracking-wider tabular-nums">
              {formatInviteCode(latest)}
            </p>
          </div>
          <Button variant="secondary" onClick={() => copy(latest)}>
            <Copy aria-hidden />
            Copy
          </Button>
        </div>
      )}

      {error && <p className="text-danger">Couldn't load invites. Check your connection.</p>}

      {sorted.length === 0 ? (
        <p className="text-muted">No invites yet.</p>
      ) : (
        <ul className="border-t border-border">
          {sorted.map((invite) => {
            const active =
              inviteProblem(
                {
                  expiresAtMs: invite.expiresAt.toMillis(),
                  uses: invite.uses,
                  maxUses: invite.maxUses,
                },
                now,
              ) === null;
            return (
              <li
                key={invite.code}
                className="flex min-h-14 items-center gap-2 border-b border-border py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium tracking-wide tabular-nums">
                    {formatInviteCode(invite.code)}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {invite.note ? `${invite.note}, ` : ''}
                    {statusOf(invite, now)}
                  </p>
                </div>
                {active && (
                  <Button variant="secondary" size="sm" onClick={() => copy(invite.code)}>
                    <Copy aria-hidden />
                    Copy
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Revoke invite ${formatInviteCode(invite.code)}`}
                  onClick={() => setRevoking(invite)}
                >
                  Revoke
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {revoking && (
        <ConfirmModal
          open
          onClose={() => setRevoking(null)}
          title="Revoke this invite?"
          description="The code stops working straight away. Friends who already joined keep access."
          confirmLabel="Revoke"
          onConfirm={() => revokeInvite(revoking.code)}
        />
      )}
    </SettingsSection>
  );
}
