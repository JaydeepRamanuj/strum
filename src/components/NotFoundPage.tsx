import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClass } from './buttonStyles';
import { EmptyState } from './EmptyState';
import { PageHeader } from './PageHeader';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState
        icon={<Info />}
        title="That page doesn't exist"
        action={
          <Link to="/" className={buttonClass('secondary')}>
            Go home
          </Link>
        }
      />
    </>
  );
}
