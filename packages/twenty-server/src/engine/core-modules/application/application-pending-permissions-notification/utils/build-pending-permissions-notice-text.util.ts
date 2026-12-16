import {
  type PermissionSummaryEntry,
  type PermissionSummaryRecordAccess,
  type PermissionSummarySetting,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { STANDARD_PERMISSION_FLAG_DEFINITIONS } from 'src/engine/metadata-modules/permission-flag/constants/standard-permission-flag-definitions.constant';

const SETTING_TEXTS: Record<PermissionSummarySetting, string> = {
  canUpdateAllSettings: 'Update all workspace settings',
  canAccessAllTools: 'Use all tools',
  canAccessAllAgentChatChannels: 'Read and reply in all channels',
};

const joinWords = (words: string[]): string =>
  words.length <= 2
    ? words.join(' and ')
    : `${words.slice(0, -1).join(', ')}, and ${words[words.length - 1]}`;

const getRecordAccessText = (
  { canRead, canWrite, canDelete }: PermissionSummaryRecordAccess,
  target: string,
): string => {
  const actions = joinWords(
    [
      canRead ? 'read' : undefined,
      canWrite ? 'write' : undefined,
      canDelete ? 'delete' : undefined,
    ].filter(isDefined),
  );

  return `${actions.charAt(0).toUpperCase()}${actions.slice(1)} ${target}`;
};

const getEntryText = ({
  entry,
  objectLabelsByUniversalIdentifier,
}: {
  entry: PermissionSummaryEntry;
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): string | undefined => {
  switch (entry.type) {
    case 'allRecords':
      return getRecordAccessText(entry.access, 'all records');
    case 'objects':
      return getRecordAccessText(
        entry.access,
        entry.objectUniversalIdentifiers
          .map(
            (objectUniversalIdentifier) =>
              objectLabelsByUniversalIdentifier[objectUniversalIdentifier] ??
              'an object',
          )
          .join(', '),
      );
    case 'setting':
      return SETTING_TEXTS[entry.setting];
    case 'permissionFlag': {
      const definition = STANDARD_PERMISSION_FLAG_DEFINITIONS.find(
        ({ universalIdentifier }) =>
          universalIdentifier === entry.permissionFlagUniversalIdentifier,
      );

      return definition?.description ?? definition?.label;
    }
  }
};

export const buildPendingPermissionsNoticeText = ({
  version,
  applicationId,
  applicationName,
  entries,
  objectLabelsByUniversalIdentifier,
}: {
  version: string;
  applicationId: string;
  applicationName: string;
  entries: PermissionSummaryEntry[];
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): string =>
  [
    `Version ${version} asks for more access:`,
    ...entries
      .map((entry) =>
        getEntryText({ entry, objectLabelsByUniversalIdentifier }),
      )
      .filter(isDefined)
      .map((text) => `- ${text}`),
    '',
    `The app keeps running with its current access until an admin approves it below or in [[app:${applicationId}:${applicationName}]].`,
  ].join('\n');
