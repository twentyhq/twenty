import { definePermissionFlag } from 'twenty-sdk/define';

export const USE_EXA_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER =
  'cd3fc1de-4e84-4554-9713-d050124f7cbb';

export default definePermissionFlag({
  universalIdentifier: USE_EXA_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  key: 'USE_EXA',
  label: 'Exa Web Search',
  description: 'Search the web with Exa, as an AI tool or a workflow step',
  icon: 'IconWorldSearch',
  permissionType: 'tool',
});
