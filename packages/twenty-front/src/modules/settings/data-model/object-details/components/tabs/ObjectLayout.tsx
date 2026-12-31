import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconAddressBook, IconPencil, IconReload } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { useCanCustomizeLayout } from '@/layout-customization/hooks/useCanCustomizeLayout';
import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useResetPageLayoutToDefault } from '@/page-layout/hooks/useResetPageLayoutToDefault';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { SettingsDiscoveryHeroCard } from '@/settings/components/SettingsDiscoveryHeroCard';
import { SettingsDiscoveryHeroCardFooter } from '@/settings/components/SettingsDiscoveryHeroCardFooter';
import recordPageLayoutCoverDark from '@/settings/data-model/object-details/assets/record-page-layout-cover-dark.png';
import recordPageLayoutCoverLight from '@/settings/data-model/object-details/assets/record-page-layout-cover-light.png';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { ObjectOpenRecordInPicker } from '@/settings/data-model/object-details/components/tabs/ObjectOpenRecordInPicker';
import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';

const StyledContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

const RESET_PAGE_LAYOUT_MODAL_ID = 'reset-page-layout-to-default-modal';
const RECORD_PAGE_LAYOUT_HERO_INSTANCE_ID_PREFIX = 'record-page-layout-hero';

const LAYOUT_TAB =
  SETTINGS_OBJECT_DETAIL_PAGE_TABS[SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.LAYOUT];

type ObjectLayoutProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const ObjectLayout = ({ objectMetadataItem }: ObjectLayoutProps) => {
  const { t } = useLingui();
  const navigateApp = useNavigateApp();
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();
  const canCustomizeLayout = useCanCustomizeLayout();
  const canUpdateRecordLayouts = useHasPermissionFlag(
    PermissionFlagType.RECORD_LAYOUT_UPDATE,
  );
  const { openDialog } = useDialog();
  const { resetPageLayoutToDefault } = useResetPageLayoutToDefault();

  const pageLayout = useAtomFamilySelectorValue(
    recordPageLayoutByObjectMetadataIdFamilySelector,
    { objectMetadataId: objectMetadataItem.id },
  );

  const { records } = useFindManyRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFields: { id: true },
    limit: 1,
  });

  const firstRecord = records[0];

  const handleCustomizeRecordPage = () => {
    if (!canCustomizeLayout || !isDefined(firstRecord)) {
      return;
    }

    if (!enterLayoutCustomizationMode()) {
      return;
    }

    // Customizing a layout takes over the whole page, so it targets the main outlet even from the panel
    navigateApp(
      AppPath.RecordShowPage,
      {
        objectNameSingular: objectMetadataItem.nameSingular,
        objectRecordId: firstRecord.id,
      },
      undefined,
      { surface: 'main' },
    );
  };

  const handleResetPageLayout = () => {
    openDialog(RESET_PAGE_LAYOUT_MODAL_ID);
  };

  const handleConfirmReset = async () => {
    if (!canUpdateRecordLayouts || !isDefined(pageLayout)) {
      return;
    }

    await resetPageLayoutToDefault({
      pageLayoutId: pageLayout.id,
    });
  };

  return (
    <StyledContentContainer>
      <SettingsSectionAnchor
        sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.RECORD_PAGE}
      >
        <Section.Root>
          <Section.Header
            title={t(
              LAYOUT_TAB.sections[
                SETTINGS_OBJECT_DETAIL_SECTION_IDS.RECORD_PAGE
              ].label,
            )}
            description={t`Customize the workspace record page`}
          />
          <SettingsDiscoveryHeroCard
            lightSrc={recordPageLayoutCoverLight}
            darkSrc={recordPageLayoutCoverDark}
            coverHeight={153}
            instanceIdPrefix={RECORD_PAGE_LAYOUT_HERO_INSTANCE_ID_PREFIX}
            tabs={[]}
            footer={
              <SettingsDiscoveryHeroCardFooter
                Icon={IconAddressBook}
                title={t`Customize record page`}
                description={t`Customize how your record page looks.`}
                action={
                  <Button
                    size="sm"
                    startIcon={<IconPencil />}
                    onClick={handleCustomizeRecordPage}
                    disabled={!canCustomizeLayout || !isDefined(firstRecord)}
                    variant="solid"
                    color="accent"
                  >{t`Customize`}</Button>
                }
              />
            }
          />
        </Section.Root>
      </SettingsSectionAnchor>
      <Section.Root>
        <Section.Header
          title={t`Navigation`}
          description={t`Where records of this object open`}
        />
        <ObjectOpenRecordInPicker objectMetadataItem={objectMetadataItem} />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Reset`}
          description={t`Reset all overrides on this layout to return it to the app default`}
        />
        <Button
          size="sm"
          startIcon={<IconReload />}
          onClick={handleResetPageLayout}
          disabled={!canUpdateRecordLayouts || !isDefined(pageLayout)}
          variant="outline"
        >{t`Reset to default`}</Button>
      </Section.Root>
      <ConfirmationDialog
        dialogId={RESET_PAGE_LAYOUT_MODAL_ID}
        title={t`Reset to default`}
        subtitle={t`This action cannot be undone.`}
        onConfirmClick={handleConfirmReset}
        confirmButtonText={t`Reset`}
        confirmButtonColor="danger"
      />
    </StyledContentContainer>
  );
};
