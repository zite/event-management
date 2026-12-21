import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { seedDemo as seedDemoHelper } from '@project/shared/server/seed';

export const seedDemo = signedInFn({
  method: 'POST',
  description: 'Loads the demo event the first time the app is opened on an empty workspace',
})
  .validator(z.object({}))
  .handler(async ({ context }) => seedDemoHelper(context.user?.id ?? null));
