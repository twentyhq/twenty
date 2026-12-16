import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { ALLO_DIALER_ORIGIN } from 'src/constants/allo-dialer.constant';
import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CONTACT_CREATION_POLICY_VARIABLE_UNIVERSAL_IDENTIFIER,
  LIVE_CALLS_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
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
  allowedOutboundHosts: [
    'api.withallo.com',
    'storage.withallo.com',
    'xnqvjxlmomfcdnkluulj.supabase.co',
  ],
  requestedIframeMediaPermissions: [
    { origin: ALLO_DIALER_ORIGIN, microphone: true, camera: false },
  ],
  applicationVariables: {
    [ALLO_APPLICATION_VARIABLE_KEYS.liveCallsEnabled]: {
      universalIdentifier: LIVE_CALLS_ENABLED_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Live calls (beta)',
      description:
        'Place and receive Allo calls inside Twenty, from a dialer docked to the bottom right.',
      type: FieldType.BOOLEAN,
      isSecret: false,
      value: false,
    },
    [ALLO_APPLICATION_VARIABLE_KEYS.nameMatchingEnabled]: {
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
          label: 'Calls made and received',
          value: ALLO_CONTACT_CREATION_POLICY.outboundAndInbound,
        },
        { label: 'Calls made', value: ALLO_CONTACT_CREATION_POLICY.outbound },
        { label: 'Never', value: ALLO_CONTACT_CREATION_POLICY.none },
      ],
      isSecret: false,
      value: ALLO_CONTACT_CREATION_POLICY.outbound,
    },
  },
});
