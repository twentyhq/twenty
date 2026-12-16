import { PERMISSION_FLAG_SUMMARY_CONFIGS } from '@/marketplace/constants/PermissionFlagSummaryConfigs';
import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { buildObjectsPermissionSummaryItem } from '@/marketplace/utils/buildObjectsPermissionSummaryItem';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { t } from '@lingui/core/macro';
import { type PermissionSummaryEntry } from '@/marketplace/types/PermissionSummaryEntry';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type PermissionSummarySetting } from '@/marketplace/types/PermissionSummarySetting';
import { buildPermissionSummaryEntries } from '@/marketplace/utils/buildPermissionSummaryEntries';
import { PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  IconAddressBook,
  type IconComponent,
  IconHash,
  IconSettings,
  IconTool,
} from 'twenty-ui/icon';

export type { PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';

export type BuildPermissionSummaryOptions = {
  objectLabelsByUniversalIdentifier?: Record<string, string>;
  appObjectUniversalIdentifiers?: ReadonlySet<string>;
};

const SETTING_SUMMARY_CONFIGS: Record<
  PermissionSummarySetting,
  { Icon: IconComponent; getLabel: () => string }
> = {
  canUpdateAllSettings: {
    Icon: IconSettings,
    getLabel: () => t`Update all workspace settings`,
  },
  canAccessAllTools: { Icon: IconTool, getLabel: () => t`Use all tools` },
  canAccessAllAgentChatChannels: {
    Icon: IconHash,
    getLabel: () => t`Read and reply in all channels`,
  },
};

const toPermissionSummaryItem = ({
  entry,
  objectLabelsByUniversalIdentifier,
}: {
  entry: PermissionSummaryEntry;
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): PermissionSummaryItem | undefined => {
  switch (entry.type) {
    case 'allRecords': {
      const label = getRecordAccessLabel({
        access: entry.access,
        target: t`all records`,
      });

      return isDefined(label) ? { Icon: IconAddressBook, label } : undefined;
    }
    case 'objects':
      return buildObjectsPermissionSummaryItem({
        entry,
        objectLabelsByUniversalIdentifier,
      });
    case 'setting': {
      const { Icon, getLabel } = SETTING_SUMMARY_CONFIGS[entry.setting];

      return { Icon, label: getLabel() };
    }
    case 'permissionFlag': {
      const flagType = PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER.get(
        entry.permissionFlagUniversalIdentifier,
      );

      if (!isDefined(flagType)) {
        return undefined;
      }

      const { Icon, getLabel } = PERMISSION_FLAG_SUMMARY_CONFIGS[flagType];

      return { Icon, label: getLabel() };
    }
  }
};

export const buildPermissionSummaryFromRoleManifest = (
  defaultRole: PermissionSummaryRole,
  {
    objectLabelsByUniversalIdentifier = {},
    appObjectUniversalIdentifiers = new Set(),
  }: BuildPermissionSummaryOptions = {},
): PermissionSummaryItem[] =>
  buildPermissionSummaryEntries(defaultRole, {
    appObjectUniversalIdentifiers,
  })
    .map((entry) =>
      toPermissionSummaryItem({ entry, objectLabelsByUniversalIdentifier }),
    )
    .filter(isDefined);
