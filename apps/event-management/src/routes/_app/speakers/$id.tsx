import { createFileRoute } from '@tanstack/react-router';

/** The open record shows in a sheet over the speakers page, which reads the id from the address. */
export const Route = createFileRoute('/_app/speakers/$id')({ component: () => null });
