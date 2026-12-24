import { SystemPermissionFlag, defineApplicationRole } from 'twenty-sdk/define';

import {
  DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplicationRole({
  universalIdentifier: DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Twenty Google Chat tools role',
  description:
    'Reads workspace members to match the email of a Google Chat sender to a member, and keeps Google Chat user links so a matched account is remembered and can be unlinked. Tracks assistant requests received from Google Chat and runs the Google Chat Assistant agent as the linked member, reading and editing the records of any object, custom ones included, within the permissions of that member. Uploads the files a member sends with a question so the agent can read them. Reads the person, company or opportunity behind a record link a matched member pastes in a space, with the permissions of this role, to post a card of it. Only Google Chat user links are ever permanently deleted.',
  canReadAllObjectRecords: true,
  canUpdateAllObjectRecords: true,
  canSoftDeleteAllObjectRecords: true,
  canDestroyAllObjectRecords: false,
  canUpdateAllSettings: false,
  canBeAssignedToAgents: true,
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
  objectPermissions: [
    {
      objectUniversalIdentifier:
        GOOGLE_CHAT_USER_LINK_OBJECT_UNIVERSAL_IDENTIFIER,
      canReadObjectRecords: true,
      canUpdateObjectRecords: true,
      canSoftDeleteObjectRecords: false,
      canDestroyObjectRecords: true,
    },
  ],
  fieldPermissions: [],
  permissionFlagUniversalIdentifiers: [
    SystemPermissionFlag.AI,
    SystemPermissionFlag.UPLOAD_FILE,
  ],
});
