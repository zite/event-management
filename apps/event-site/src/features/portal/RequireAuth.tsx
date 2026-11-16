import { useEffect, type ReactNode } from 'react';
import { useAuth } from 'zitejs/auth';
import { Skeleton } from '@project/shared/ui';
import { Container } from '../../components/Section';

/** Only the portal needs a signed-in person; everything else on the site is public. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading, loginWithRedirect } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) loginWithRedirect({ redirectUrl: window.location.href });
  }, [isLoading, user, loginWithRedirect]);

  if (isLoading || !user) {
    return (
      <Container className="pb-24 pt-12 sm:pt-16" aria-busy>
        <span className="sr-only">{isLoading ? 'Checking your sign-in' : 'Taking you to sign in'}</span>
        <PortalSkeleton />
      </Container>
    );
  }
  return <>{children}</>;
}

export function PortalSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-3 w-52" />
      <Skeleton className="mt-6 h-14 w-2/3 max-w-lg" />
      <Skeleton className="mt-4 h-4 w-1/2 max-w-md" />
      <div className="mt-10 flex gap-6 border-b border-line pb-3">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="mt-10 h-[280px] w-full max-w-[880px] rounded-2xl" />
    </div>
  );
}
