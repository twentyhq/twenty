import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { type SettingsObjectDetailVisibilityObjectMetadataItem } from '@/settings/data-model/object-details/types/SettingsObjectDetailVisibilityObjectMetadataItem';
import { getSettingsObjectDetailVisibility } from '@/settings/data-model/object-details/utils/getSettingsObjectDetailVisibility';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export const getVisibleSettingsObjectDetailTabs = ({
  objectMetadataItem,
  isReadOnly,
}: {
  objectMetadataItem: SettingsObjectDetailVisibilityObjectMetadataItem;
  isReadOnly: boolean;
}): Record<string, SettingsTabDefinition> => {
  const {
    isLayoutTabShown,
    isRelationsSectionShown,
    isRelatedRecordsSectionShown,
    isValidationRulesSectionShown,
    isDangerZoneSectionShown,
  } = getSettingsObjectDetailVisibility({ objectMetadataItem, isReadOnly });

  const hiddenTabIds: string[] = [
    ...(isLayoutTabShown ? [] : [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.LAYOUT]),
  ];

  const hiddenSectionIds: string[] = [
    ...(isRelationsSectionShown
      ? []
      : [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS]),
    ...(isRelatedRecordsSectionShown
      ? []
      : [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS]),
    ...(isValidationRulesSectionShown
      ? []
      : [SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES]),
    ...(isDangerZoneSectionShown
      ? []
      : [SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE]),
  ];

  const tabs: Record<string, SettingsTabDefinition> =
    SETTINGS_OBJECT_DETAIL_PAGE_TABS;

  return Object.fromEntries(
    Object.entries(tabs)
      .filter(([tabId]) => !hiddenTabIds.includes(tabId))
      .map(([tabId, tab]) => [
        tabId,
        {
          ...tab,
          sections: Object.fromEntries(
            Object.entries(tab.sections ?? {}).filter(
              ([sectionId]) => !hiddenSectionIds.includes(sectionId),
            ),
          ),
        },
      ]),
  );
};
