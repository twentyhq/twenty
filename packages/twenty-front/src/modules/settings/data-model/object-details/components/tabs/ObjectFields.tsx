import { NavigationButton } from '@/ui/input/components/NavigationButton';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsObjectRelationsTable } from '@/settings/data-model/object-details/components/SettingsObjectRelationsTable';
import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { getSettingsObjectDetailVisibility } from '@/settings/data-model/object-details/utils/getSettingsObjectDetailVisibility';
import { styled } from '@linaria/react';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { FieldMetadataType, SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { SettingsObjectFieldTable } from '@/settings/data-model/object-details/components/SettingsObjectFieldTable';

const StyledButtonContainer = styled.div`
  display: flex;
  justify-content: flex-end;
  padding-top: ${themeCssVariables.spacing[2]};
`;

const StyledContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[10]};
`;

const FIELDS_TAB =
  SETTINGS_OBJECT_DETAIL_PAGE_TABS[SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.FIELDS];

type ObjectFieldsProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const ObjectFields = ({ objectMetadataItem }: ObjectFieldsProps) => {
  const { t } = useLingui();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  const readonly =
    isObjectMetadataReadOnly({
      objectMetadataItem,
    }) || isDDLLocked;

  const objectLabelSingular = objectMetadataItem.labelSingular;

  const { isRelationsSectionShown } = getSettingsObjectDetailVisibility({
    objectMetadataItem,
    isReadOnly: readonly,
  });

  return (
    <StyledContentContainer>
      {isRelationsSectionShown && (
        <SettingsSectionAnchor
          sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS}
        >
          <Section.Root>
            <Section.Header
              title={t(
                FIELDS_TAB.sections[
                  SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS
                ].label,
              )}
              description={t`Relation between this object and other objects`}
            />
            <SettingsObjectRelationsTable
              objectMetadataItem={objectMetadataItem}
            />
            <StyledButtonContainer>
              {!readonly && (
                <NavigationButton
                  to={getSettingsPath(
                    SettingsPath.ObjectNewFieldConfigure,
                    { objectNamePlural: objectMetadataItem.namePlural },
                    { fieldType: FieldMetadataType.MORPH_RELATION },
                  )}
                  startIcon={<IconPlus />}
                  size="sm"
                  variant="outline"
                >{t`Add relation`}</NavigationButton>
              )}
            </StyledButtonContainer>
          </Section.Root>
        </SettingsSectionAnchor>
      )}
      <Section.Root>
        <Section.Header
          title={t`Fields`}
          description={t`Customise the fields available in the ${objectLabelSingular} views and their display order in the ${objectLabelSingular} detail view and menus.`}
        />
        <SettingsObjectFieldTable
          objectMetadataItem={objectMetadataItem}
          mode="view"
          excludeRelations
        />
        <StyledButtonContainer>
          {!readonly && (
            <NavigationButton
              to={getSettingsPath(
                SettingsPath.ObjectNewFieldConfigure,
                { objectNamePlural: objectMetadataItem.namePlural },
                { fieldType: FieldMetadataType.TEXT },
              )}
              startIcon={<IconPlus />}
              size="sm"
              variant="outline"
            >{t`Add Field`}</NavigationButton>
          )}
        </StyledButtonContainer>
      </Section.Root>
    </StyledContentContainer>
  );
};
