import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { type SettingsObjectDetailVisibilityObjectMetadataItem } from '@/settings/data-model/object-details/types/SettingsObjectDetailVisibilityObjectMetadataItem';
import { getVisibleSettingsObjectDetailTabs } from '@/settings/data-model/object-details/utils/getVisibleSettingsObjectDetailTabs';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { buildSettingsPageSearchEntries } from '@/settings/search/utils/buildSettingsPageSearchEntries';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { getAccessibleSettingsTabs } from '@/settings/utils/getAccessibleSettingsTabs';

type BuildSettingsObjectSearchEntriesArgs = {
  objectMetadataItems: (Pick<
    EnrichedObjectMetadataItem,
    'namePlural' | 'labelPlural' | 'labelSingular' | 'icon' | 'isUIEditable'
  > &
    SettingsObjectDetailVisibilityObjectMetadataItem)[];
  dataModelPageLabel: string;
  isDDLLocked: boolean;
  hasRequiredAccess: (
    tabOrSection: SettingsTabDefinition | SettingsSectionDefinition,
  ) => boolean;
  translate: (message: MessageDescriptor) => string;
  getIcon: (iconKey?: string | null) => IconComponent;
};

export const buildSettingsObjectSearchEntries = ({
  objectMetadataItems,
  dataModelPageLabel,
  isDDLLocked,
  hasRequiredAccess,
  translate,
  getIcon,
}: BuildSettingsObjectSearchEntriesArgs): SettingsSearchEntry[] =>
  objectMetadataItems.flatMap((objectMetadataItem) =>
    buildSettingsPageSearchEntries({
      id: `${SettingsPath.Objects}/${objectMetadataItem.namePlural}`,
      label: objectMetadataItem.labelPlural,
      keywords: [objectMetadataItem.labelSingular],
      breadcrumb: [dataModelPageLabel],
      Icon: getIcon(objectMetadataItem.icon),
      tabs: getAccessibleSettingsTabs({
        tabs: getVisibleSettingsObjectDetailTabs({
          objectMetadataItem,
          isReadOnly:
            isObjectMetadataReadOnly({ objectMetadataItem }) || isDDLLocked,
        }),
        hasRequiredAccess,
      }),
      getLink: (hash) =>
        getSettingsPath(
          SettingsPath.ObjectDetail,
          { objectNamePlural: objectMetadataItem.namePlural },
          undefined,
          hash,
        ),
      translate,
    }),
  );
