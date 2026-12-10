import { defineApplicationRole } from 'twenty-sdk/define';

import {
  CALL_OBJECT_UNIVERSAL_IDENTIFIER,
  DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const READ_AND_WRITE = {
  canReadAllRecords: true,
  canCreateAllRecords: true,
  canUpdateAllRecords: true,
};

export default defineApplicationRole({
  universalIdentifier: DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Allo sync role',
  description: 'Writes Allo calls into Call records.',
  recordsPermissions: {
    canReadAllRecords: false,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [
      {
        objectUniversalIdentifier: CALL_OBJECT_UNIVERSAL_IDENTIFIER,
        ...READ_AND_WRITE,
      },
    ],
  },
  permissionFlagUniversalIdentifiers: [],
  canUpdateAllSettings: false,
  canBeAssignedToAgents: false,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
});
