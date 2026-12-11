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
import { filterSettingsTabs } from '@/settings/utils/filterSettingsTabs';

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
  objectMetadataItems.flatMap((objectMetadataItem) => {
    const objectEntryId = `${SettingsPath.Objects}/${objectMetadataItem.namePlural}`;

    return buildSettingsPageSearchEntries({
      id: objectEntryId,
      label: objectMetadataItem.labelPlural,
      keywords: [objectMetadataItem.labelSingular],
      breadcrumb: [dataModelPageLabel],
      Icon: getIcon(objectMetadataItem.icon),
      tabs: filterSettingsTabs({
        tabs: getVisibleSettingsObjectDetailTabs({
          objectMetadataItem,
          isReadOnly:
            isObjectMetadataReadOnly({ objectMetadataItem }) || isDDLLocked,
        }),
        isKept: ({ tabOrSection }) => hasRequiredAccess(tabOrSection),
      }),
      getLink: (hash) =>
        getSettingsPath(
          SettingsPath.ObjectDetail,
          { objectNamePlural: objectMetadataItem.namePlural },
          undefined,
          hash,
        ),
      translate,
    }).map((entry) =>
      entry.id === objectEntryId
        ? entry
        : {
            ...entry,
            objectLabels: [
              objectMetadataItem.labelPlural,
              objectMetadataItem.labelSingular,
            ],
          },
    );
  });
