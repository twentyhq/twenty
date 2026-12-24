import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';

type StandardPermissionFlagPresentation = Partial<
  Pick<FlatPermissionFlag, 'label' | 'description' | 'icon'>
> &
  Pick<
    FlatPermissionFlag,
    | 'isRelevantForUsers'
    | 'isRelevantForAgents'
    | 'isRelevantForApiKeys'
    | 'position'
  >;

const PRESENTATION_PROPERTIES = [
  'label',
  'description',
  'icon',
  'isRelevantForUsers',
  'isRelevantForAgents',
  'isRelevantForApiKeys',
  'position',
] as const satisfies (keyof StandardPermissionFlagPresentation)[];

const EVERYONE = {
  isRelevantForUsers: true,
  isRelevantForAgents: true,
  isRelevantForApiKeys: true,
};

const USERS_ONLY = {
  isRelevantForUsers: true,
  isRelevantForAgents: false,
  isRelevantForApiKeys: false,
};

const USERS_AND_API_KEYS = {
  isRelevantForUsers: true,
  isRelevantForAgents: false,
  isRelevantForApiKeys: true,
};

// Pinned to what the role settings page showed when these moved to the server
const STANDARD_PERMISSION_FLAG_PRESENTATIONS: Record<
  string,
  StandardPermissionFlagPresentation
> = {
  [SystemPermissionFlag.API_KEYS_AND_WEBHOOKS]: {
    label: 'Developers',
    description: 'Manage API keys, webhooks, and apps',
    icon: 'IconCode',
    ...EVERYONE,
    position: 0,
  },
  [SystemPermissionFlag.WORKSPACE]: { ...EVERYONE, position: 1 },
  [SystemPermissionFlag.WORKSPACE_MEMBERS]: { ...EVERYONE, position: 2 },
  [SystemPermissionFlag.ROLES]: { ...EVERYONE, position: 3 },
  [SystemPermissionFlag.DATA_MODEL]: { ...EVERYONE, position: 4 },
  [SystemPermissionFlag.SECURITY]: { ...EVERYONE, position: 5 },
  [SystemPermissionFlag.WORKFLOWS]: { ...EVERYONE, position: 6 },
  [SystemPermissionFlag.SSO_BYPASS]: { ...USERS_ONLY, position: 7 },
  [SystemPermissionFlag.IMPERSONATE]: { ...USERS_ONLY, position: 8 },
  [SystemPermissionFlag.APPLICATIONS]: { ...EVERYONE, position: 9 },
  [SystemPermissionFlag.MARKETPLACE_APPS]: { ...EVERYONE, position: 10 },
  [SystemPermissionFlag.LAYOUTS]: { ...EVERYONE, position: 11 },
  [SystemPermissionFlag.BILLING]: { ...USERS_ONLY, position: 12 },
  [SystemPermissionFlag.AI_SETTINGS]: { ...EVERYONE, position: 13 },
  [SystemPermissionFlag.READ_PRIVATE_CHANNELS]: { ...EVERYONE, position: 14 },
  [SystemPermissionFlag.AI]: { ...USERS_AND_API_KEYS, position: 15 },
  [SystemPermissionFlag.UPLOAD_FILE]: { ...USERS_AND_API_KEYS, position: 16 },
  [SystemPermissionFlag.DOWNLOAD_FILE]: {
    ...USERS_AND_API_KEYS,
    position: 17,
  },
  [SystemPermissionFlag.SEND_EMAIL_TOOL]: { ...EVERYONE, position: 18 },
  [SystemPermissionFlag.CREATE_CALENDAR_EVENT_TOOL]: {
    ...EVERYONE,
    position: 19,
  },
  [SystemPermissionFlag.HTTP_REQUEST_TOOL]: {
    isRelevantForUsers: false,
    isRelevantForAgents: true,
    isRelevantForApiKeys: false,
    position: 20,
  },
  [SystemPermissionFlag.CODE_INTERPRETER_TOOL]: {
    isRelevantForUsers: true,
    isRelevantForAgents: true,
    isRelevantForApiKeys: false,
    position: 21,
  },
  [SystemPermissionFlag.IMPORT_CSV]: { ...USERS_AND_API_KEYS, position: 22 },
  [SystemPermissionFlag.EXPORT_CSV]: { ...USERS_AND_API_KEYS, position: 23 },
  [SystemPermissionFlag.CONNECTED_ACCOUNTS]: { ...USERS_ONLY, position: 24 },
  [SystemPermissionFlag.PROFILE_INFORMATION]: { ...USERS_ONLY, position: 25 },
  [SystemPermissionFlag.VIEWS]: { ...EVERYONE, position: 26 },
};

export const buildStandardPermissionFlagPresentationUpdates = ({
  flatPermissionFlagsByUniversalIdentifier,
  now,
}: {
  flatPermissionFlagsByUniversalIdentifier: Partial<
    Record<string, FlatPermissionFlag>
  >;
  now: string;
}): FlatPermissionFlag[] =>
  Object.entries(STANDARD_PERMISSION_FLAG_PRESENTATIONS).flatMap(
    ([universalIdentifier, presentation]) => {
      const permissionFlag =
        flatPermissionFlagsByUniversalIdentifier[universalIdentifier];

      if (
        !isDefined(permissionFlag) ||
        permissionFlag.applicationUniversalIdentifier !==
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
      ) {
        return [];
      }

      const updatedPermissionFlag = { ...permissionFlag, ...presentation };

      const isUpToDate = PRESENTATION_PROPERTIES.every(
        (property) =>
          updatedPermissionFlag[property] === permissionFlag[property],
      );

      return isUpToDate ? [] : [{ ...updatedPermissionFlag, updatedAt: now }];
    },
  );
