import { type MessageDescriptor } from '@lingui/core';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { type SettingsObjectDetailVisibilityObjectMetadataItem } from '@/settings/data-model/object-details/types/SettingsObjectDetailVisibilityObjectMetadataItem';
import { getSettingsObjectDetailVisibility } from '@/settings/data-model/object-details/utils/getSettingsObjectDetailVisibility';
import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

const OBJECT_DETAIL_TABS: Record<string, SettingsTabDefinition> =
  SETTINGS_OBJECT_DETAIL_PAGE_TABS;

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
    const objectPath = `${SettingsPath.Objects}/${objectMetadataItem.namePlural}`;
    const objectIcon = getIcon(objectMetadataItem.icon);

    const getObjectLink = (hash?: string) =>
      getSettingsPath(
        SettingsPath.ObjectDetail,
        { objectNamePlural: objectMetadataItem.namePlural },
        undefined,
        hash,
      );

    const {
      isLayoutTabShown,
      isRelationsSectionShown,
      isRelatedRecordsSectionShown,
      isValidationRulesSectionShown,
    } = getSettingsObjectDetailVisibility(objectMetadataItem);

    const isReadOnly =
      isObjectMetadataReadOnly({ objectMetadataItem }) || isDDLLocked;

    const isTabShown: Record<string, boolean> = {
      [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.LAYOUT]: isLayoutTabShown,
    };

    const isSectionShown: Record<string, boolean> = {
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS]: isRelationsSectionShown,
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS]:
        isRelatedRecordsSectionShown,
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES]:
        isValidationRulesSectionShown,
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE]: !isReadOnly,
    };

    const objectEntry: SettingsSearchEntry = {
      id: objectPath,
      label: objectMetadataItem.labelPlural,
      keywords: [objectMetadataItem.labelSingular],
      breadcrumb: [dataModelPageLabel],
      Icon: objectIcon,
      link: getObjectLink(),
    };

    const tabEntries = Object.entries(OBJECT_DETAIL_TABS)
      .filter(([tabId]) => isTabShown[tabId] !== false)
      .flatMap(([tabId, tab]): SettingsSearchEntry[] => {
        const tabLabel = translate(tab.label);

        const sectionEntries = Object.entries(tab.sections ?? {})
          .filter(
            ([sectionId, section]) =>
              isSectionShown[sectionId] !== false && hasRequiredAccess(section),
          )
          .map(([sectionId, section]): SettingsSearchEntry => ({
            id: `${objectPath}#${tabId}/${sectionId}`,
            label: translate(section.label),
            keywords: (section.keywords ?? []).map(translate),
            breadcrumb: [
              dataModelPageLabel,
              objectMetadataItem.labelPlural,
              tabLabel,
            ],
            Icon: objectIcon,
            link: getObjectLink(`${tabId}/${sectionId}`),
          }));

        return [
          {
            id: `${objectPath}#${tabId}`,
            label: tabLabel,
            keywords: [],
            breadcrumb: [dataModelPageLabel, objectMetadataItem.labelPlural],
            Icon: tab.Icon,
            link: getObjectLink(tabId),
          },
          ...sectionEntries,
        ];
      });

    return [objectEntry, ...tabEntries];
  });
