import { definePermissionFlag } from 'twenty-sdk/define';

import { USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default definePermissionFlag({
  universalIdentifier: USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  key: 'USE_LINKEDIN',
  label: 'LinkedIn Actions',
  description:
    'Search, enrich and act on LinkedIn from a connected account, as an AI tool or a workflow step',
  icon: 'IconBrandLinkedin',
  permissionType: 'tool',
});
