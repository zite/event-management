import { createFileRoute } from '@tanstack/react-router';
import { FaqPage } from '../../features/faq/FaqPage';
export const Route = createFileRoute('/_app/faq')({
  component: FaqPage,
});
