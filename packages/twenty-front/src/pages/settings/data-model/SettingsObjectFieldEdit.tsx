import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { isValidReturnToPath } from '@/auth/utils/isValidReturnToPath';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useFieldMetadataItem } from '@/object-metadata/hooks/useFieldMetadataItem';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useGetRelationMetadata } from '@/object-metadata/hooks/useGetRelationMetadata';
import { useUpdateOneFieldMetadataItem } from '@/object-metadata/hooks/useUpdateOneFieldMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { getFieldMetadataItemInputKey } from '@/object-metadata/utils/getFieldMetadataItemInputKey';
import { formatFieldMetadataItemInput } from '@/object-metadata/utils/formatFieldMetadataItemInput';
import { isLabelIdentifierField } from '@/object-metadata/utils/isLabelIdentifierField';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { resolveJunctionConfig } from '@/object-record/record-field/ui/utils/junction/resolveJunctionConfig';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsAdvancedSections } from '@/settings/advanced-sections/components/SettingsAdvancedSections';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { SettingsDataModelFieldApiNameForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldApiNameForm';
import { SettingsDataModelFieldDescriptionForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldDescriptionForm';
import { SettingsDataModelFieldIconLabelForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { SettingsDataModelFieldFormulaSection } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaSection';
import { SettingsDataModelFieldRelationPreviewBanner } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationPreviewBanner';
import { SettingsDataModelFieldRelationSection } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationSection';
import { SettingsDataModelFieldPreviewBanner } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreviewBanner';
import { isCustomNonRelationField } from '@/settings/data-model/fields/forms/utils/isCustomNonRelationField';
import { useCountRecordsWithSelectOptionValues } from '@/settings/data-model/fields/forms/select/hooks/useCountRecordsWithSelectOptionValues';
import { getRemovedSelectOptions } from '@/settings/data-model/fields/forms/select/utils/getRemovedSelectOptions';
import { SettingsDataModelFieldSettingsFormCard } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldSettingsFormCard';
import { hasFieldTypeSettings } from '@/settings/data-model/fields/forms/utils/hasFieldTypeSettings';
import { settingsFieldFormSchema } from '@/settings/data-model/fields/forms/validation-schemas/settingsFieldFormSchema';
import { type SettingsDataModelFieldEditFormValues } from '@/settings/data-model/types/SettingsDataModelFieldEditFormValues';
import { usePageLayoutWidgetsReadingField } from '@/page-layout/hooks/usePageLayoutWidgetsReadingField';
import { getFieldRemovalPageLayoutWidgetsWarning } from '@/page-layout/utils/getFieldRemovalPageLayoutWidgetsWarning';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { getFieldDeactivationConfirmationSubtitle } from '@/settings/data-model/utils/getFieldDeactivationConfirmationSubtitle';
import { SettingsTranslationsCard } from '@/settings/translations/components/SettingsTranslationsCard';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { navigationMemorizedUrlState } from '@/ui/navigation/states/navigationMemorizedUrlState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useValidationRulesReadingField } from '@/validation-rules/hooks/useValidationRulesReadingField';
import { getFieldDeletionConfirmationSubtitle } from '@/validation-rules/utils/getFieldDeletionConfirmationSubtitle';
import { getFieldRemovalValidationRulesWarning } from '@/validation-rules/utils/getFieldRemovalValidationRulesWarning';
import { zodResolver } from '@hookform/resolvers/zod';
import { plural } from '@lingui/core/macro';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import omit from 'lodash.omit';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isEmptyObject,
  isFieldMetadataSelectKind,
  isMorphRelationHead,
  isNonEmptyArray,
  getFieldMetadataFormulaEvaluation,
  printFieldMetadataFormula,
} from 'twenty-shared/utils';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconArchive, IconArchiveOff, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { getFieldMetadataItemInitialValues } from '@/settings/data-model/fields/forms/utils/getFieldMetadataItemInitialValues';

const DELETE_FIELD_MODAL_ID = 'delete-field-confirmation-modal';
const DEACTIVATE_FIELD_MODAL_ID = 'deactivate-field-confirmation-modal';
const REMOVE_SELECT_OPTIONS_MODAL_ID =
  'remove-select-options-confirmation-modal';

type PendingSelectOptionsRemoval = {
  formValues: SettingsDataModelFieldEditFormValues;
  removedOptions: FieldMetadataItemOption[];
  affectedRecordCount: number | undefined;
};
const StyledDangerButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

export const SettingsObjectFieldEdit = () => {
  const navigateSettings = useNavigateSettings();
  const navigateApp = useNavigateApp();
  const workspaceSurface = useWorkspaceSurface();
  const { t } = useLingui();

  const { openDialog, closeDialog } = useDialog();
  const { enqueueToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();
  const stateReturnTo =
    typeof location.state === 'object' &&
    location.state !== null &&
    'returnTo' in location.state &&
    typeof location.state.returnTo === 'string' &&
    isValidReturnToPath(location.state.returnTo)
      ? location.state.returnTo
      : undefined;
  const navigationMemorizedUrl = useAtomStateValue(navigationMemorizedUrlState);
  const returnTo =
    stateReturnTo ??
    (workspaceSurface.type === 'main' &&
    isValidReturnToPath(navigationMemorizedUrl)
      ? navigationMemorizedUrl
      : undefined);

  const { objectNamePlural = '', fieldName = '' } = useParams();

  const { findObjectMetadataItemByNamePlural, objectMetadataItems } =
    useFilteredObjectMetadataItems();

  const objectMetadataItem =
    findObjectMetadataItemByNamePlural(objectNamePlural);

  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  const readonly =
    isObjectMetadataReadOnly({
      objectMetadataItem,
    }) || isDDLLocked;

  const {
    deactivateMetadataField,
    activateMetadataField,
    deleteMetadataField,
  } = useFieldMetadataItem();

  const [newNameDuringSave, setNewNameDuringSave] = useState<string | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingSelectOptionsRemoval, setPendingSelectOptionsRemoval] =
    useState<PendingSelectOptionsRemoval | null>(null);

  const fieldMetadataItem = objectMetadataItem?.fields.find(
    (fieldMetadataItem) =>
      fieldMetadataItem.name === fieldName ||
      fieldMetadataItem.name === newNameDuringSave,
  );

  const deactivateFieldModalId = `${DEACTIVATE_FIELD_MODAL_ID}-${workspaceSurface.type}`;
  const removeSelectOptionsModalId = `${REMOVE_SELECT_OPTIONS_MODAL_ID}-${workspaceSurface.type}`;

  const {
    validationRulesReadingField,
    loading: isLoadingValidationRules,
    hasFailedToLoad: hasValidationRulesFailedToLoad,
  } = useValidationRulesReadingField({
    fieldMetadataId: fieldMetadataItem?.id ?? '',
  });
  const validationRulesWarning = getFieldRemovalValidationRulesWarning({
    validationRulesReadingField,
    hasFailedToLoad: hasValidationRulesFailedToLoad,
  });

  const { pageLayoutWidgetsReadingField, arePageLayoutWidgetsLoaded } =
    usePageLayoutWidgetsReadingField({
      fieldUniversalIdentifier:
        fieldMetadataItem?.universalIdentifier ?? fieldMetadataItem?.id,
    });
  const pageLayoutWidgetsWarning = getFieldRemovalPageLayoutWidgetsWarning({
    pageLayoutWidgetsReadingField,
    arePageLayoutWidgetsLoaded,
  });
  const deactivationWarning = getFieldDeactivationConfirmationSubtitle({
    validationRulesWarning,
    pageLayoutWidgetsWarning,
  });

  const isReverseJunctionRelation =
    resolveJunctionConfig({
      settings: fieldMetadataItem?.settings,
      relationObjectMetadataId:
        fieldMetadataItem?.relation?.targetObjectMetadata.id ?? '',
      relationTargetFieldMetadataId:
        fieldMetadataItem?.relation?.targetFieldMetadata.id,
      sourceObjectMetadataId: objectMetadataItem?.id,
      objectMetadataItems,
    })?.direction === 'reverse';

  const isRelationLayout =
    !isReverseJunctionRelation &&
    (fieldMetadataItem?.type === FieldMetadataType.RELATION ||
      fieldMetadataItem?.type === FieldMetadataType.MORPH_RELATION);

  const getRelationMetadata = useGetRelationMetadata();
  const { updateOneFieldMetadataItem } = useUpdateOneFieldMetadataItem();
  const { countRecordsWithSelectOptionValues } =
    useCountRecordsWithSelectOptionValues();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  const { settings, defaultValue } =
    getFieldMetadataItemInitialValues(fieldMetadataItem);
  const { expression: formulaExpression, currencyCodeExpression } =
    printFieldMetadataFormula({
      formula: fieldMetadataItem?.formula,
      fields: isDefined(objectMetadataItem)
        ? buildFormulaFieldEditorInputs({
            objectMetadataItem,
            objectMetadataItems,
            fieldMetadataId: fieldMetadataItem?.id,
          }).fields
        : [],
    });

  const formConfig = useForm<SettingsDataModelFieldEditFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(
      settingsFieldFormSchema().refine(({ name }) => name !== '', {
        path: ['name'],
        error: () => t`Name cannot be empty.`,
      }),
    ),
    defaultValues: {
      icon: fieldMetadataItem?.icon ?? 'Icon',
      type: fieldMetadataItem?.type as SettingsFieldType,
      label: fieldMetadataItem?.label ?? '',
      description: fieldMetadataItem?.description,
      isLabelSyncedWithName: fieldMetadataItem?.isLabelSyncedWithName ?? true,
      settings,
      defaultValue,
      formula: formulaExpression ?? '',
      formulaCurrencyCode: currencyCodeExpression ?? '',
      formulaEvaluation: getFieldMetadataFormulaEvaluation({
        formula: fieldMetadataItem?.formula,
      }),
    },
  });

  useEffect(() => {
    if (
      workspaceSurface.type === 'main' &&
      !isDeleting &&
      (!objectMetadataItem || !fieldMetadataItem)
    ) {
      navigateApp(AppPath.NotFound);
    }
  }, [
    navigateApp,
    objectMetadataItem,
    fieldMetadataItem,
    isDeleting,
    workspaceSurface.type,
  ]);

  const { isValid, isSubmitting, dirtyFields } = formConfig.formState;

  const isDirty = !isEmptyObject(dirtyFields);

  const canSave = isDirty && isValid && !isSubmitting;

  if (!isDefined(objectMetadataItem) || !isDefined(fieldMetadataItem)) {
    return workspaceSurface.type === 'side-panel' ? (
      <WorkspaceRouteUnavailable />
    ) : null;
  }

  const isCustomField = getIsMetadataItemCustom(fieldMetadataItem);

  const isApiNameEditable = isCustomNonRelationField({
    isCustomField,
    fieldType: fieldMetadataItem.type,
  });

  const apiNameSectionTitle = t`API name`;
  const translationsSectionTitle = t`Translations`;

  // Mirrors the server guard: system-managed fields only accept activation changes
  const isFieldPropertiesReadonly =
    readonly ||
    (fieldMetadataItem.isSystemSideEffect === true &&
      !isMorphRelationHead(fieldMetadataItem));

  const fieldLabel = fieldMetadataItem.label;
  const objectLabel = objectMetadataItem.labelPlural;

  const isLabelIdentifier = isLabelIdentifierField({
    fieldMetadataItem: fieldMetadataItem,
    objectMetadataItem: objectMetadataItem,
  });

  const fieldNamesThatCannotBeDeactivated = [
    'createdAt',
    'createdBy',
    'deletedAt',
    'updatedAt',
  ];

  const fieldCanBeDeactivated = !fieldNamesThatCannotBeDeactivated.includes(
    fieldMetadataItem.name,
  );

  const removedOptionLabels = (
    pendingSelectOptionsRemoval?.removedOptions ?? []
  )
    .map((option) => option.label)
    .join(', ');
  const affectedRecordCount = pendingSelectOptionsRemoval?.affectedRecordCount;
  const selectOptionsRemovalSubtitle = isDefined(affectedRecordCount)
    ? plural(affectedRecordCount, {
        one: `# record uses ${removedOptionLabels}. Its value will be cleared and this cannot be undone. Deactivate the option instead to keep the value.`,
        other: `# records use ${removedOptionLabels}. Their value will be cleared and this cannot be undone. Deactivate the option instead to keep the values.`,
      })
    : t`Records using ${removedOptionLabels} will have their value cleared and this cannot be undone. Deactivate the option instead to keep the values.`;

  const handleSave = async (
    formValues: SettingsDataModelFieldEditFormValues,
  ) => {
    if (isFieldPropertiesReadonly) {
      return;
    }

    const removedOptions =
      isFieldMetadataSelectKind(fieldMetadataItem.type) &&
      'options' in formConfig.formState.dirtyFields
        ? getRemovedSelectOptions({
            initialOptions: fieldMetadataItem.options ?? [],
            nextOptions: formValues.options ?? [],
          })
        : [];

    if (!isNonEmptyArray(removedOptions)) {
      await saveField(formValues);
      return;
    }

    const affectedRecordCount = await countRecordsWithSelectOptionValues({
      objectMetadataItem,
      fieldMetadataItem,
      optionValues: removedOptions.map((option) => option.value),
    });

    if (affectedRecordCount === 0) {
      await saveField(formValues);
      return;
    }

    setPendingSelectOptionsRemoval({
      formValues,
      removedOptions,
      affectedRecordCount,
    });
    openDialog(removeSelectOptionsModalId);
  };

  const confirmSelectOptionsRemoval = async () => {
    if (!isDefined(pendingSelectOptionsRemoval)) {
      return;
    }

    await saveField(pendingSelectOptionsRemoval.formValues);
  };

  const saveField = async (
    formValues: SettingsDataModelFieldEditFormValues,
  ) => {
    const { dirtyFields } = formConfig.formState;
    setNewNameDuringSave(formValues.name);

    if (
      formValues.type === FieldMetadataType.RELATION &&
      'relation' in formValues &&
      'relation' in dirtyFields
    ) {
      const { relationFieldMetadataItem } =
        getRelationMetadata({
          fieldMetadataItem: fieldMetadataItem,
        }) ?? {};

      if (isDefined(relationFieldMetadataItem)) {
        const result = await updateOneFieldMetadataItem({
          objectMetadataId: objectMetadataItem.id,
          fieldMetadataIdToUpdate: relationFieldMetadataItem.id,
          updatePayload: formValues.relation.field,
        });

        if (result.status === 'failed') {
          return;
        }
      }
    }

    const otherDirtyFields = omit(dirtyFields, 'relation');

    if (Object.keys(otherDirtyFields).length > 0) {
      const dirtyInputKeys = Object.keys(otherDirtyFields).map(
        getFieldMetadataItemInputKey,
      );
      const formattedInput = Object.fromEntries(
        Object.entries(formatFieldMetadataItemInput(formValues)).filter(
          ([key]) => dirtyInputKeys.includes(key),
        ),
      );

      const updateResult = await updateOneFieldMetadataItem({
        objectMetadataId: objectMetadataItem.id,
        fieldMetadataIdToUpdate: fieldMetadataItem.id,
        updatePayload: formattedInput,
      });

      if (updateResult.status === 'successful') {
        navigateBackOrToSettings();
      }
    }
  };

  const navigateBackOrToSettings = () => {
    if (isDefined(returnTo)) {
      navigate(returnTo, { replace: true });
      return;
    }

    navigateSettings(SettingsPath.ObjectDetail, {
      objectNamePlural,
    });
  };

  const handleCancel = () => {
    navigateBackOrToSettings();
  };

  const handleDeactivate = () => {
    if (readonly) {
      return;
    }

    if (
      isDefined(validationRulesWarning) ||
      isDefined(pageLayoutWidgetsWarning)
    ) {
      openDialog(deactivateFieldModalId);

      return;
    }

    void confirmDeactivate();
  };

  const confirmDeactivate = async () => {
    const deactivationResult = await deactivateMetadataField(
      fieldMetadataItem.id,
      objectMetadataItem.id,
    );
    if (deactivationResult.status === 'successful') {
      navigateSettings(SettingsPath.ObjectDetail, {
        objectNamePlural,
      });
    }
  };

  const handleActivate = async () => {
    if (readonly) {
      return;
    }

    const activationResult = await activateMetadataField(
      fieldMetadataItem.id,
      objectMetadataItem.id,
    );

    if (activationResult.status === 'successful') {
      navigateSettings(SettingsPath.ObjectDetail, {
        objectNamePlural,
      });
    }
  };

  const handleDelete = () => {
    if (readonly || !isCustomField) {
      return;
    }

    openDialog(DELETE_FIELD_MODAL_ID);
  };

  const confirmDelete = async () => {
    if (!isDefined(objectMetadataItem) || !isDefined(fieldMetadataItem)) {
      return;
    }

    setIsDeleting(true);

    const deleteResult = await deleteMetadataField({
      idToDelete: fieldMetadataItem.id,
    });

    if (deleteResult.status === 'successful') {
      enqueueToast({ status: 'success', children: t`Field deleted` });
      closeDialog(DELETE_FIELD_MODAL_ID);
      navigateSettings(SettingsPath.ObjectDetail, {
        objectNamePlural,
      });
      return;
    }

    setIsDeleting(false);
    closeDialog(DELETE_FIELD_MODAL_ID);
  };

  return (
    <>
      {/* oxlint-disable-next-line react/jsx-props-no-spreading */}
      <FormProvider {...formConfig}>
        <SettingsPageLayout
          title={fieldMetadataItem?.label}
          links={[
            {
              children: t`Workspace`,
              href: getSettingsPath(SettingsPath.General),
            },
            {
              children: t`Objects`,
              href: getSettingsPath(SettingsPath.Objects),
            },
            {
              children: objectMetadataItem.labelPlural,
              href: getSettingsPath(SettingsPath.ObjectDetail, {
                objectNamePlural,
              }),
            },
            {
              children: fieldMetadataItem.label,
            },
          ]}
          actionButton={
            <SaveAndCancelButtons
              isLoading={isSubmitting}
              isSaveDisabled={!canSave || isFieldPropertiesReadonly}
              isCancelDisabled={isSubmitting || readonly}
              onCancel={handleCancel}
              onSave={formConfig.handleSubmit(handleSave)}
            />
          }
        >
          <SettingsPageContainer>
            {isRelationLayout ? (
              <>
                <SettingsDataModelFieldRelationPreviewBanner
                  objectNameSingular={objectMetadataItem.nameSingular}
                />
                <SettingsDataModelFieldRelationSection
                  objectMetadataItem={objectMetadataItem}
                  fieldMetadataItem={fieldMetadataItem}
                  readonly={isFieldPropertiesReadonly}
                />
              </>
            ) : (
              <>
                {!isReverseJunctionRelation && (
                  <SettingsDataModelFieldPreviewBanner
                    fieldType={fieldMetadataItem.type}
                    objectNameSingular={objectMetadataItem.nameSingular}
                  />
                )}
                <Section.Root>
                  <Section.Header
                    title={t`Icon and Name`}
                    description={t`The name and icon of this field`}
                  />
                  <SettingsDataModelFieldIconLabelForm
                    fieldMetadataItem={fieldMetadataItem}
                    maxLength={FIELD_NAME_MAXIMUM_LENGTH}
                    isCreationMode={false}
                    readonly={isFieldPropertiesReadonly}
                  />
                </Section.Root>
                {!isReverseJunctionRelation &&
                  hasFieldTypeSettings(fieldMetadataItem.type) && (
                    <Section.Root>
                      {fieldMetadataItem.isUnique ? (
                        <Section.Header
                          title={t`Values`}
                          description={t`The values of this field must be unique`}
                        />
                      ) : (
                        <Section.Header
                          title={t`Values`}
                          description={t`The values of this field`}
                        />
                      )}
                      <SettingsDataModelFieldSettingsFormCard
                        fieldType={fieldMetadataItem.type}
                        existingFieldMetadataId={fieldMetadataItem.id}
                        objectNameSingular={objectMetadataItem.nameSingular}
                        disabled={isFieldPropertiesReadonly}
                      />
                    </Section.Root>
                  )}
              </>
            )}
            {isCustomField && !isFieldPropertiesReadonly && (
              <SettingsDataModelFieldFormulaSection
                objectMetadataItem={objectMetadataItem}
                fieldType={fieldMetadataItem.type}
                existingFieldMetadataId={fieldMetadataItem.id}
              />
            )}
            <Section.Root>
              <Section.Header
                title={t`Description`}
                description={t`The description of this field`}
              />
              <SettingsDataModelFieldDescriptionForm
                fieldMetadataItem={fieldMetadataItem}
                disabled={isFieldPropertiesReadonly}
              />
            </Section.Root>

            <SettingsAdvancedSections
              sectionLabels={
                isApiNameEditable
                  ? [apiNameSectionTitle, translationsSectionTitle]
                  : [translationsSectionTitle]
              }
              hasError={isDefined(formConfig.formState.errors.name)}
            >
              {isApiNameEditable && (
                <Section.Root>
                  <Section.Header
                    title={apiNameSectionTitle}
                    description={t`How this field is named in the API`}
                  />
                  <SettingsDataModelFieldApiNameForm
                    fieldMetadataItem={fieldMetadataItem}
                    readonly={isFieldPropertiesReadonly}
                  />
                </Section.Root>
              )}
              <Section.Root>
                <Section.Header
                  title={translationsSectionTitle}
                  description={t`What each language displays for this field's labels`}
                />
                <SettingsTranslationsCard
                  objectNamePlural={objectNamePlural}
                  fieldName={fieldMetadataItem.name}
                  disabled={isDirty}
                />
              </Section.Root>
            </SettingsAdvancedSections>

            {!isLabelIdentifier && !readonly && fieldCanBeDeactivated && (
              <Section.Root>
                <Section.Header
                  title={t`Danger zone`}
                  description={t`Deactivate this field`}
                />
                <StyledDangerButtons>
                  <Button
                    startIcon={
                      fieldMetadataItem.isActive ? (
                        <IconArchive />
                      ) : (
                        <IconArchiveOff />
                      )
                    }
                    size="sm"
                    disabled={isLoadingValidationRules}
                    onClick={
                      fieldMetadataItem.isActive
                        ? handleDeactivate
                        : handleActivate
                    }
                    variant="outline"
                  >
                    {fieldMetadataItem.isActive ? t`Deactivate` : t`Activate`}
                  </Button>
                  {isCustomField && (
                    <Button
                      startIcon={<IconTrash />}
                      size="sm"
                      disabled={isLoadingValidationRules}
                      onClick={handleDelete}
                      variant="outline"
                      color="danger"
                    >{t`Delete`}</Button>
                  )}
                </StyledDangerButtons>
              </Section.Root>
            )}
          </SettingsPageContainer>
        </SettingsPageLayout>
      </FormProvider>
      <ConfirmationDialog
        dialogId={removeSelectOptionsModalId}
        title={t`Remove ${removedOptionLabels}?`}
        subtitle={selectOptionsRemovalSubtitle}
        confirmButtonText={t`Remove and save`}
        onConfirmClick={confirmSelectOptionsRemoval}
        onClose={() => setPendingSelectOptionsRemoval(null)}
        shouldWaitForConfirmBeforeClosing
      />
      <ConfirmationDialog
        dialogId={deactivateFieldModalId}
        title={t`Deactivate ${fieldLabel} field?`}
        subtitle={deactivationWarning}
        confirmButtonText={t`Deactivate`}
        onConfirmClick={confirmDeactivate}
        onClose={() => closeDialog(deactivateFieldModalId)}
      />
      {isCustomField && (
        <ConfirmationDialog
          dialogId={DELETE_FIELD_MODAL_ID}
          title={t`Delete ${fieldLabel} field?`}
          subtitle={getFieldDeletionConfirmationSubtitle({
            objectLabel,
            validationRulesWarning,
            validationRulesReadingField,
            pageLayoutWidgetsWarning,
          })}
          confirmButtonText={t`Delete`}
          confirmationValue="yes"
          confirmationPlaceholder="yes"
          onConfirmClick={confirmDelete}
          onClose={() => closeDialog(DELETE_FIELD_MODAL_ID)}
          loading={isDeleting}
        />
      )}
    </>
  );
};
