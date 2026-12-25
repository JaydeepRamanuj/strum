import { LogOut } from 'lucide-react';
import { Button } from '@/components/Button';
import { useAuth } from '@/features/auth/useAuth';
import { UserAvatar } from '@/features/auth/UserAvatar';
import { useSongs } from '@/features/library/useSongs';
import { podcastBytes } from '@/features/podcasts/deletedPodcasts';
import { usePodcastStore } from '@/features/podcasts/podcastStore';
import { formatBytes } from '@/lib/formatters';
import { SettingsSection } from './SettingsSection';

const sum = (songs: { bytes: number }[]) => songs.reduce((total, s) => total + (s.bytes || 0), 0);

/** Who is signed in, how much space the user's songs take, and sign out. */
export function AccountSection() {
  const { user, signOut } = useAuth();
  const { songs: library } = useSongs();
  const { songs: deleted } = useSongs(true);
  const own = usePodcastStore((s) => s.own);
  if (!user) return null;

  const name = user.displayName ?? user.email ?? 'You';
  const podcasts = podcastBytes(own ?? []);
  const podcastCount = (own ?? []).filter((p) => !p.deleted).length;
  const used = sum(library) + podcasts.used;
  const waiting = sum(deleted) + podcasts.waiting;

  return (
    <SettingsSection title="Account">
      <div className="flex flex-wrap items-center gap-3">
        <UserAvatar name={name} photoURL={user.photoURL} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{name}</p>
          {user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
        </div>
        <Button variant="secondary" onClick={() => void signOut()}>
          <LogOut aria-hidden />
          Sign out
        </Button>
      </div>
      <p className="mt-3 text-muted">
        Your uploads use {formatBytes(used)}: {library.length}{' '}
        {library.length === 1 ? 'song' : 'songs'}
        {podcastCount > 0 && ` and ${podcastCount} ${podcastCount === 1 ? 'podcast' : 'podcasts'}`}.
        {waiting > 0 && ` Deleted files use another ${formatBytes(waiting)}.`}
      </p>
    </SettingsSection>
  );
}
