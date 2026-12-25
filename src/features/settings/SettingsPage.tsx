import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/features/auth/useAuth';
import { FriendsSection } from '@/features/invites/FriendsSection';
import { InvitesSection } from '@/features/invites/InvitesSection';
import { useIsAdmin } from '@/features/invites/useIsAdmin';
import { AboutSection } from './AboutSection';
import { AccountSection } from './AccountSection';
import { AppearanceSection } from './AppearanceSection';
import { DuplicateIndexSection } from './DuplicateIndexSection';
import { DeletedFilesSection } from './DeletedFilesSection';

export function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const adminEmail = user?.email ?? '';

  return (
    <>
      <PageHeader title="Settings" />
      <div className="pb-8">
        <AccountSection />
        <AppearanceSection />
        {isAdmin && adminEmail && (
          <>
            <InvitesSection adminEmail={adminEmail} />
            <FriendsSection adminEmail={adminEmail} />
            <DuplicateIndexSection />
          </>
        )}
        <DeletedFilesSection />
        <AboutSection />
      </div>
    </>
  );
}
