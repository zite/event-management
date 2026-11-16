import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { seedDemo } from '@project/shared/server/seed';

export default createEndpoint({
  description: 'Loads the demo event the first time the app is opened on an empty workspace',
  inputSchema: z.object({}),
  outputSchema: z.object({ created: z.number() }),
  execute: async ({ context }) => seedDemo(context.user?.id ?? null),
});
