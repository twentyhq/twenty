import { definePermissionFlag } from 'twenty-sdk/define';

import { USE_PEOPLE_DATA_LABS_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default definePermissionFlag({
  universalIdentifier:
    USE_PEOPLE_DATA_LABS_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  key: 'USE_PEOPLE_DATA_LABS',
  label: 'People Data Labs Enrichment',
  description:
    'Enrich people and companies with People Data Labs, as an AI tool or a workflow step',
  icon: 'IconSparkles',
  permissionType: 'tool',
});
