import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CONTACT_CREATION_POLICY_VARIABLE_UNIVERSAL_IDENTIFIER,
  CONTACT_SYNC_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
  NAME_MATCHING_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Allo',
  description:
    'Log every Allo phone call in Twenty as a Call, with its recording, transcript and summary.',
  logo: 'public/logo.svg',
  author: 'Twenty',
  category: 'Communication',
  websiteUrl:
    'https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/public/allo',
  termsUrl: 'https://www.twenty.com/terms',
  emailSupport: 'contact@twenty.com',
  issueReportUrl: 'https://github.com/twentyhq/twenty/issues',
  galleryImages: [
    'public/gallery/allo-cover.png',
    'public/gallery/allo-incoming-call.png',
    'public/gallery/allo-call-log.png',
    'public/gallery/allo-recording.png',
  ],
  allowedOutboundHosts: [
    'api.withallo.com',
    'storage.withallo.com',
    'xnqvjxlmomfcdnkluulj.supabase.co',
  ],
  applicationVariables: {
    [ALLO_APPLICATION_VARIABLE_KEYS.isNameMatchingEnabled]: {
      universalIdentifier: NAME_MATCHING_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Match callers by name',
      description:
        'When no person has the number, give it to the only person with the same first and last name and no phone.',
      type: FieldType.BOOLEAN,
      isSecret: false,
      value: true,
    },
    [ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy]: {
      universalIdentifier:
        CONTACT_CREATION_POLICY_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Create contacts',
      description: 'Add a new person when no one in Twenty matches the caller.',
      type: FieldType.SELECT,
      options: [
        {
          label: 'Outgoing and incoming calls',
          value: ALLO_CONTACT_CREATION_POLICY.outboundAndInbound,
        },
        {
          label: 'Outgoing calls',
          value: ALLO_CONTACT_CREATION_POLICY.outbound,
        },
        { label: 'Never', value: ALLO_CONTACT_CREATION_POLICY.none },
      ],
      isSecret: false,
      value: ALLO_CONTACT_CREATION_POLICY.outbound,
    },
    [ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled]: {
      universalIdentifier: CONTACT_SYNC_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Contact sync to Allo',
      description:
        "Send your people and companies to Allo, so it shows who's calling.",
      type: FieldType.BOOLEAN,
      isSecret: false,
      value: false,
    },
  },
});
