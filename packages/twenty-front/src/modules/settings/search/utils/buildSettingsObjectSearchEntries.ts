import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';

export const buildSettingsObjectSearchEntries = ({
  objectMetadataItems,
  dataModelPageLabel,
  getIcon,
}: {
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'namePlural' | 'labelPlural' | 'labelSingular' | 'icon'
  >[];
  dataModelPageLabel: string;
  getIcon: (iconKey?: string | null) => IconComponent;
}): SettingsSearchEntry[] =>
  objectMetadataItems.map((objectMetadataItem) => ({
    id: `${SettingsPath.Objects}/${objectMetadataItem.namePlural}`,
    label: objectMetadataItem.labelPlural,
    keywords: [objectMetadataItem.labelSingular],
    breadcrumb: [dataModelPageLabel],
    Icon: getIcon(objectMetadataItem.icon),
    link: getSettingsPath(SettingsPath.ObjectDetail, {
      objectNamePlural: objectMetadataItem.namePlural,
    }),
  }));
