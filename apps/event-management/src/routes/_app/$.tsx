import { createFileRoute, redirect } from '@tanstack/react-router';

/** Unknown addresses open the overview, as they always have. */
export const Route = createFileRoute('/_app/$')({
  beforeLoad: () => {
    throw redirect({ to: '/overview', replace: true });
  },
});
