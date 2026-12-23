import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useDeleteOneObjectMetadataItem } from '@/object-metadata/hooks/useDeleteOneObjectMetadataItem';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useUpdateOneObjectMetadataItem } from '@/object-metadata/hooks/useUpdateOneObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectColorWithFallback } from '@/object-metadata/utils/getObjectColorWithFallback';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { SettingsObjectRelatedRecordPathsSection } from '@/related-record-paths/components/SettingsObjectRelatedRecordPathsSection';
import { useHasRelatedRecordPathsEntitlement } from '@/related-record-paths/hooks/useHasRelatedRecordPathsEntitlement';
import { SettingsAdvancedSections } from '@/settings/advanced-sections/components/SettingsAdvancedSections';
import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { SettingsCard } from '@/settings/components/SettingsCard';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsTextLink } from '@/settings/components/SettingsTextLink';
import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { SettingsUpdateDataModelObjectAboutForm } from '@/settings/data-model/object-details/components/SettingsUpdateDataModelObjectAboutForm';
import { useSaveUpdateDataModelObjectAboutForm } from '@/settings/data-model/object-details/hooks/useSaveUpdateDataModelObjectAboutForm';
import { SettingsUpdateDataModelObjectApiNamesForm } from '@/settings/data-model/object-details/components/SettingsUpdateDataModelObjectApiNamesForm';
import { SettingsObjectValidationRulesSection } from '@/settings/data-model/object-details/components/tabs/SettingsObjectValidationRulesSection';
import { SETTINGS_OBJECT_DETAIL_PAGE_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailPageTabs';
import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { getSettingsObjectDetailVisibility } from '@/settings/data-model/object-details/utils/getSettingsObjectDetailVisibility';
import { SettingsDataModelObjectPreviewBanner } from '@/settings/data-model/objects/components/SettingsDataModelObjectPreviewBanner';
import { SettingsDataModelObjectIdentifiersForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectIdentifiersForm';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';
import { useSettingsRequiredAccess } from '@/settings/hooks/useSettingsRequiredAccess';
import {
  type SettingsDataModelObjectAboutFormValues,
  settingsDataModelObjectAboutFormSchema,
} from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { SettingsTranslationsCard } from '@/settings/translations/components/SettingsTranslationsCard';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { parseTabRouteHash } from '@/ui/layout/tab-list/utils/parseTabRouteHash';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useHasValidationRulesEntitlement } from '@/validation-rules/hooks/useHasValidationRulesEntitlement';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@linaria/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined, isEmptyObject } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconArchive, IconBolt, IconSearch, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type ObjectSettingsProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  isDeleting: boolean;
  setIsDeleting: (isDeleting: boolean) => void;
};

const StyledContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

const StyledObjectPreview = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledDangerButtonsContainer = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const DELETE_OBJECT_MODAL_ID = 'delete-object-confirmation-modal';

const SETTINGS_TAB =
  SETTINGS_OBJECT_DETAIL_PAGE_TABS[
    SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.SETTINGS
  ];

export const ObjectSettings = ({
  objectMetadataItem,
  isDeleting,
  setIsDeleting,
}: ObjectSettingsProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { hash, key: locationKey } = useLocation();
  const navigate = useNavigateSettings();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const { updateOneObjectMetadataItem } = useUpdateOneObjectMetadataItem();
  const { deleteOneObjectMetadataItem } = useDeleteOneObjectMetadataItem();
  const { enqueueToast } = useToast();
  const { openDialog, closeDialog } = useDialog();

  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  const aboutFormConfig = useForm<SettingsDataModelObjectAboutFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(settingsDataModelObjectAboutFormSchema),
    defaultValues: {
      description: objectMetadataItem.description,
      icon: objectMetadataItem.icon ?? undefined,
      isLabelSyncedWithName: objectMetadataItem.isLabelSyncedWithName,
      labelPlural: objectMetadataItem.labelPlural,
      labelSingular: objectMetadataItem.labelSingular,
      namePlural: objectMetadataItem.namePlural,
      nameSingular: objectMetadataItem.nameSingular,
      ...(getIsMetadataItemCustom(objectMetadataItem)
        ? { color: getObjectColorWithFallback(objectMetadataItem) }
        : {}),
    },
  });
  const isReadOnly =
    isObjectMetadataReadOnly({ objectMetadataItem }) || isDDLLocked;

  const aboutFormSave = useSaveUpdateDataModelObjectAboutForm({
    objectMetadataItem,
    formConfig: aboutFormConfig,
    readonly: isReadOnly,
  });

  const hasUnsavedAboutEdits = !isEmptyObject(
    aboutFormConfig.formState.dirtyFields,
  );

  const {
    isRelatedRecordsSectionShown,
    isValidationRulesSectionShown,
    isDangerZoneSectionShown,
  } = getSettingsObjectDetailVisibility({ objectMetadataItem, isReadOnly });

  const hasValidationRulesEntitlement = useHasValidationRulesEntitlement();
  const { hasRequiredAccess } = useSettingsRequiredAccess();
  const hasRelatedRecordPathsEntitlement =
    useHasRelatedRecordPathsEntitlement();
  const relatedRecordsPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.RLS,
  );
  const validationRulesPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.VALIDATION_RULES,
  );

  const apiNamesSectionTitle = t`API names`;
  const translationsSectionTitle = t`Translations`;
  const searchSectionTitle = t`Search`;
  const indexesSectionTitle = t`Indexes`;

  const handleDisable = async () => {
    const result = await updateOneObjectMetadataItem({
      idToUpdate: objectMetadataItem.id,
      updatePayload: { isActive: false },
    });

    if (result.status === 'successful') {
      navigate(SettingsPath.Objects);
    }
  };

  const handleDelete = () => {
    openDialog(DELETE_OBJECT_MODAL_ID);
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    const result = await deleteOneObjectMetadataItem(objectMetadataItem.id);

    if (result.status === 'successful') {
      enqueueToast({ status: 'success', children: t`Object deleted` });
      closeDialog(DELETE_OBJECT_MODAL_ID);
      navigate(SettingsPath.Objects);
      return;
    }

    setIsDeleting(false);
    closeDialog(DELETE_OBJECT_MODAL_ID);
  };

  const objectLabel = objectMetadataItem.labelPlural;

  return (
    <StyledContentContainer>
      <Section.Root>
        <Section.Header
          title={t`About`}
          description={t`Name in both singular (e.g., 'Invoice') and plural (e.g., 'Invoices') forms.`}
        />
        <StyledObjectPreview>
          <SettingsDataModelObjectPreviewBanner
            objectMetadataItem={objectMetadataItem}
          />
        </StyledObjectPreview>
        <SettingsUpdateDataModelObjectAboutForm
          objectMetadataItem={objectMetadataItem}
          formConfig={aboutFormConfig}
          saveForm={aboutFormSave}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Options`}
          description={t`Choose the fields that will identify your records`}
        />
        <SettingsDataModelObjectIdentifiersForm
          objectMetadataItem={objectMetadataItem}
        />
      </Section.Root>
      {isRelatedRecordsSectionShown &&
        hasRequiredAccess(
          SETTINGS_TAB.sections[
            SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS
          ],
        ) && (
          <SettingsSectionAnchor
            sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS}
          >
            <Section.Root>
              <Section.Header
                title={t(
                  SETTINGS_TAB.sections[
                    SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS
                  ].label,
                )}
                description={
                  <Trans>
                    Roles that can't see {objectLabel} can't see these related
                    records either.{' '}
                    <SettingsTextLink
                      variant="secondary"
                      to={getSettingsPath(SettingsPath.Roles)}
                    >
                      Set in Roles
                    </SettingsTextLink>
                  </Trans>
                }
                actions={
                  <OrganizationAdornment
                    entitlementKey={BillingEntitlementKey.RLS}
                  />
                }
              />
              {hasRelatedRecordPathsEntitlement ? (
                <SettingsObjectRelatedRecordPathsSection
                  objectMetadataItem={objectMetadataItem}
                  isReadOnly={isDDLLocked}
                />
              ) : (
                <SettingsEnterpriseFeatureGateCard
                  entitlementKey={BillingEntitlementKey.RLS}
                  description={t`Upgrade to ${relatedRecordsPlanLabel} to set related records.`}
                />
              )}
            </Section.Root>
          </SettingsSectionAnchor>
        )}
      {isValidationRulesSectionShown && (
        <SettingsSectionAnchor
          sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES}
        >
          <Section.Root>
            <Section.Header
              title={t(
                SETTINGS_TAB.sections[
                  SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES
                ].label,
              )}
              description={t`Block records that break your rules, like an opportunity marked Won with no amount. Checked on every save.`}
              actions={
                <OrganizationAdornment
                  entitlementKey={BillingEntitlementKey.VALIDATION_RULES}
                />
              }
            />
            {hasValidationRulesEntitlement ? (
              <SettingsObjectValidationRulesSection
                objectMetadataItem={objectMetadataItem}
                isReadOnly={isReadOnly}
              />
            ) : (
              <SettingsEnterpriseFeatureGateCard
                entitlementKey={BillingEntitlementKey.VALIDATION_RULES}
                description={t`Upgrade to ${validationRulesPlanLabel} to set validation rules.`}
              />
            )}
          </Section.Root>
        </SettingsSectionAnchor>
      )}
      <SettingsSectionAnchor
        sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.ADVANCED}
      >
        <SettingsAdvancedSections
          openRequestKey={
            parseTabRouteHash(hash).sectionId ===
            SETTINGS_OBJECT_DETAIL_SECTION_IDS.ADVANCED
              ? locationKey
              : undefined
          }
          sectionLabels={[
            apiNamesSectionTitle,
            translationsSectionTitle,
            searchSectionTitle,
            indexesSectionTitle,
          ]}
          hasError={
            !aboutFormConfig.watch('isLabelSyncedWithName') &&
            (isDefined(aboutFormConfig.formState.errors.nameSingular) ||
              isDefined(aboutFormConfig.formState.errors.namePlural))
          }
        >
          <Section.Root>
            <Section.Header
              title={apiNamesSectionTitle}
              description={t`How this object is named in the API`}
            />
            <SettingsUpdateDataModelObjectApiNamesForm
              objectMetadataItem={objectMetadataItem}
              formConfig={aboutFormConfig}
              saveForm={aboutFormSave}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={translationsSectionTitle}
              description={t`What each language displays for this object`}
            />
            <SettingsTranslationsCard
              objectNamePlural={objectMetadataItem.namePlural}
              disabled={hasUnsavedAboutEdits}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={searchSectionTitle}
              description={t`Configure how this object appears in search results`}
            />
            <SettingsCard
              to={getSettingsPath(SettingsPath.ObjectSearch, {
                objectNamePlural: objectMetadataItem.namePlural,
              })}
              Icon={<IconSearch size={theme.icon.size.md} />}
              title={t`Configure search`}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={indexesSectionTitle}
              description={t`Speed up reads on the fields you filter or sort by most`}
            />
            <SettingsCard
              to={getSettingsPath(SettingsPath.ObjectIndexes, {
                objectNamePlural: objectMetadataItem.namePlural,
              })}
              Icon={<IconBolt size={theme.icon.size.md} />}
              title={t`Manage indexes`}
            />
          </Section.Root>
        </SettingsAdvancedSections>
      </SettingsSectionAnchor>
      {isDangerZoneSectionShown && (
        <SettingsSectionAnchor
          sectionId={SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE}
        >
          <Section.Root>
            <Section.Header
              title={t(
                SETTINGS_TAB.sections[
                  SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE
                ].label,
              )}
              description={t`Deactivate object`}
            />
            <StyledDangerButtonsContainer>
              <Button
                startIcon={<IconArchive />}
                size="sm"
                onClick={handleDisable}
              >{t`Deactivate`}</Button>
              {getIsMetadataItemCustom(objectMetadataItem) && (
                <Button
                  startIcon={<IconTrash />}
                  size="sm"
                  onClick={handleDelete}
                  variant="outline"
                  color="danger"
                >{t`Delete`}</Button>
              )}
            </StyledDangerButtonsContainer>
          </Section.Root>
        </SettingsSectionAnchor>
      )}
      <ConfirmationDialog
        dialogId={DELETE_OBJECT_MODAL_ID}
        title={t`Delete ${objectLabel} object?`}
        subtitle={t`This will permanently delete the object and all its records. Type "yes" to confirm.`}
        confirmButtonText={t`Delete`}
        onConfirmClick={confirmDelete}
        onClose={() => closeDialog(DELETE_OBJECT_MODAL_ID)}
        confirmationValue="yes"
        confirmationPlaceholder="yes"
        loading={isDeleting}
      />
    </StyledContentContainer>
  );
};
