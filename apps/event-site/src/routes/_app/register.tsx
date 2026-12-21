import { createFileRoute } from '@tanstack/react-router';
import { siteQuery } from '../../features/site/queries';
import { z } from 'zod';
import { RegisterPage } from '../../features/register/RegisterPage';
export const Route = createFileRoute('/_app/register')({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  validateSearch: z.object({ ticket: z.coerce.string().optional() }),
  component: RegisterPage,
});
