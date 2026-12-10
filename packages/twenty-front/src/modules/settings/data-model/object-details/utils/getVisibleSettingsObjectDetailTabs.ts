import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { type SettingsObjectDetailVisibilityObjectMetadataItem } from '@/settings/data-model/object-details/types/SettingsObjectDetailVisibilityObjectMetadataItem';
import { getSettingsObjectDetailVisibility } from '@/settings/data-model/object-details/utils/getSettingsObjectDetailVisibility';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { filterSettingsTabs } from '@/settings/utils/filterSettingsTabs';

type SettingsObjectDetailTabOrSectionId =
  | (typeof SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS)[keyof typeof SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS]
  | (typeof SETTINGS_OBJECT_DETAIL_SECTION_IDS)[keyof typeof SETTINGS_OBJECT_DETAIL_SECTION_IDS];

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

  const isShownById: Record<string, boolean> = {
    [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.FIELDS]: true,
    [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.SETTINGS]: true,
    [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.LAYOUT]: isLayoutTabShown,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS]: isRelationsSectionShown,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.ABOUT]: true,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.OPTIONS]: true,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS]:
      isRelatedRecordsSectionShown,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES]:
      isValidationRulesSectionShown,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.ADVANCED]: true,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE]: isDangerZoneSectionShown,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RECORD_PAGE]: true,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.NAVIGATION]: true,
    [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RESET]: true,
  } satisfies Record<SettingsObjectDetailTabOrSectionId, boolean>;

  return filterSettingsTabs({
    tabs: SETTINGS_OBJECT_DETAIL_PAGE_TABS,
    isKept: ({ id }) => isShownById[id] === true,
  });
};
