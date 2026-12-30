import { defineApplication } from 'twenty-sdk/define';

export default defineApplication({
  universalIdentifier: process.env.SUPPORT_APPLICATION_IDENTIFIER ?? '50990000-0000-4000-8000-00000000000a',
  displayName: 'Support',
  description: 'Workspace application',
});
