import { Download, Ellipsis, LogOut, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Menu } from '@/components/Menu';
import { MenuHeader } from '@/components/MenuHeader';
import { useInstallApp } from '@/features/pwa/useInstallApp';
import { useAuth } from './useAuth';
import { UserAvatar } from './UserAvatar';

interface ProfileMenuProps {
  /** `full` shows name + email next to the avatar (sidebar); `compact` is just the avatar. */
  variant?: 'full' | 'compact';
  align?: 'start' | 'end';
}

export function ProfileMenu({ variant = 'compact', align = 'end' }: ProfileMenuProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { canInstall, install } = useInstallApp();
  if (!user) return null;

  const name = user.displayName ?? user.email ?? 'You';

  return (
    <Menu
      align={align}
      className={variant === 'full' ? 'flex' : 'inline-flex'}
      header={
        <MenuHeader
          image={<UserAvatar name={name} photoURL={user.photoURL} />}
          title={name}
          subtitle={user.email}
        />
      }
      items={[
        { label: 'Settings and themes', icon: <Settings />, onSelect: () => navigate('/settings') },
        ...(canInstall
          ? [{ label: 'Install app', icon: <Download />, onSelect: () => void install() }]
          : []),
        { label: 'Sign out', icon: <LogOut />, onSelect: () => void signOut() },
      ]}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Account"
          className={
            variant === 'full'
              ? 'flex w-full min-w-0 items-center gap-2.5 rounded-[9px] p-2 text-left hover:bg-hover'
              : 'rounded-[9px]'
          }
        >
          <UserAvatar name={name} photoURL={user.photoURL} />
          {variant === 'full' && (
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              {user.email && (
                <span className="block truncate text-2xs text-muted">{user.email}</span>
              )}
            </span>
          )}
          {variant === 'full' && <Ellipsis className="size-4 text-muted" aria-hidden />}
        </button>
      )}
    />
  );
}
