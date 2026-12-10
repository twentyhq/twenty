import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { LINKEDIN_NEW_CONNECTION_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: LINKEDIN_NEW_CONNECTION_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'newConnection',
  label: 'LinkedIn New Connection',
  description:
    'A connected LinkedIn account has a new connection, such as an accepted invitation. LinkedIn can report it up to a few hours late.',
  icon: 'IconBrandLinkedin',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: { type: 'string', label: 'Account ID' },
      accountProfileUrl: { type: 'string', label: 'Account profile URL' },
      accountProfileHandle: {
        type: 'string',
        label: 'Account handle',
        description:
          'Such as john-ternus. Left out when the profile URL has none.',
      },
      personId: {
        type: 'record',
        label: 'Person',
        description: 'Left out when the new connection matches no Person.',
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
      },
      profileUrl: { type: 'string', label: 'Profile URL' },
      handle: {
        type: 'string',
        label: 'Handle',
        description:
          'Such as john-ternus. Left out when the profile URL has none.',
      },
      name: { type: 'string', label: 'Name' },
      firstName: { type: 'string', label: 'First name' },
      lastName: { type: 'string', label: 'Last name' },
      connectedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Connected at',
      },
    },
    required: [
      'connectedAccountId',
      'accountProfileUrl',
      'profileUrl',
      'name',
      'connectedAt',
    ],
  },
});
