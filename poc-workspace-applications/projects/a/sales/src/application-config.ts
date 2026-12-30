import { defineApplication } from 'twenty-sdk/define';

export default defineApplication({
  universalIdentifier: process.env.SALES_APPLICATION_IDENTIFIER ?? '5a1e5000-0000-4000-8000-00000000000a',
  displayName: 'Sales',
  description: 'Workspace application',
});
