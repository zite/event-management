import { createFileRoute } from '@tanstack/react-router';
import { VenuePage } from '../../features/venue/VenuePage';
export const Route = createFileRoute('/_app/venue')({
  component: VenuePage,
});
