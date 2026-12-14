import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useFieldMetadataItem } from '@/object-metadata/hooks/useFieldMetadataItem';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsWizardStepBar } from '@/settings/components/layout/SettingsWizardStepBar';
import { SettingsObjectNewFieldHeaderIcon } from '@/settings/data-model/fields/components/SettingsObjectNewFieldHeaderIcon';
import { SettingsDataModelNewFieldFormAi } from '@/settings/data-model/fields/forms/components/SettingsDataModelNewFieldFormAi';
import { SettingsDataModelFieldFormulaSection } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaSection';
import { SettingsDataModelFieldSettingsFormCard } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldSettingsFormCard';
import { SettingsDataModelFieldTypeSelect } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldTypeSelect';
import { SettingsDataModelFieldRelationFormCard } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationFormCard';
import { SettingsDataModelFieldRelationPreviewBanner } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationPreviewBanner';
import { SettingsDataModelFieldPreviewBanner } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreviewBanner';
import { SettingsDataModelFieldIconLabelForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { hasFieldTypeSettings } from '@/settings/data-model/fields/forms/utils/hasFieldTypeSettings';
import { SettingsDataModelNewFieldNameAndTypeForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelNewFieldNameAndTypeForm';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { settingsFieldFormSchema } from '@/settings/data-model/fields/forms/validation-schemas/settingsFieldFormSchema';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useParams, useSearchParams } from 'react-router-dom';
import { FIELD_TYPE_DEFAULT_ICONS } from 'twenty-shared/constants';
import {
  AppPath,
  type RelationCreationPayload,
  SettingsPath,
} from 'twenty-shared/types';
import {
  getSettingsPath,
  isDefined,
  isFormulaFieldMetadataType,
} from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { type z } from 'zod';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type SettingsDataModelNewFieldFormValues = z.infer<
  ReturnType<typeof settingsFieldFormSchema>
> &
  any;

const DEFAULT_ICON_FOR_NEW_FIELD = 'IconUsers';

export const SettingsObjectNewFieldConfigure = () => {
  const { t } = useLingui();

  const navigateApp = useNavigateApp();
  const navigate = useNavigateSettings();
  const workspaceSurface = useWorkspaceSurface();

  const { objectNamePlural = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const fieldType =
    (searchParams.get('fieldType') as FieldMetadataType) ||
    FieldMetadataType.TEXT;
  const { enqueueToast } = useToast();

  const { findObjectMetadataItemByNamePlural } =
    useFilteredObjectMetadataItems();
  const activeObjectMetadataItem =
    findObjectMetadataItemByNamePlural(objectNamePlural);
  const { createMetadataField } = useFieldMetadataItem();

  const formConfig = useForm<SettingsDataModelNewFieldFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(
      settingsFieldFormSchema({
        existingOtherLabels: activeObjectMetadataItem?.fields.map(
          (value) => value.name,
        ),
        sourceObjectMetadataId: activeObjectMetadataItem?.id,
      }),
    ),
    defaultValues: {
      type: fieldType,
      icon: FIELD_TYPE_DEFAULT_ICONS[fieldType] ?? DEFAULT_ICON_FOR_NEW_FIELD,
      label: '',
      name: '',
    },
  });

  useEffect(() => {
    formConfig.setValue(
      'icon',
      FIELD_TYPE_DEFAULT_ICONS[fieldType] ?? DEFAULT_ICON_FOR_NEW_FIELD,
    );
  }, [fieldType, formConfig]);

  const isMorphRelationField = fieldType === FieldMetadataType.MORPH_RELATION;

  const handleFieldTypeChange = (nextFieldType: SettingsFieldType) => {
    const { label, name, formula, formulaEvaluation } = formConfig.getValues();
    const isFormulaKept = isFormulaFieldMetadataType(
      nextFieldType as FieldMetadataType,
    );

    formConfig.reset({
      type: nextFieldType,
      icon:
        FIELD_TYPE_DEFAULT_ICONS[nextFieldType] ?? DEFAULT_ICON_FOR_NEW_FIELD,
      label,
      name,
      formula: isFormulaKept ? formula : undefined,
      formulaEvaluation: isFormulaKept ? formulaEvaluation : undefined,
    });
    setSearchParams({ fieldType: nextFieldType }, { replace: true });
  };

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (
      workspaceSurface.type === 'main' &&
      !isDefined(activeObjectMetadataItem)
    ) {
      navigateApp(AppPath.NotFound);
    }
  }, [activeObjectMetadataItem, navigateApp, workspaceSurface.type]);

  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  if (!isDefined(activeObjectMetadataItem)) {
    return workspaceSurface.type === 'side-panel' ? (
      <WorkspaceRouteUnavailable />
    ) : null;
  }

  const { isValid, isSubmitting } = formConfig.formState;

  const canSave = isValid && !isSubmitting && !isDDLLocked;

  const handleSave = async (
    formValues: SettingsDataModelNewFieldFormValues,
  ) => {
    setIsSaving(true);

    const createCleanUp = (
      creationResult: Awaited<ReturnType<typeof createMetadataField>>,
    ) => {
      if (creationResult.status === 'successful') {
        navigate(SettingsPath.ObjectDetail, {
          objectNamePlural,
        });
      }
      setIsSaving(false);
    };

    if (formValues.type !== FieldMetadataType.MORPH_RELATION) {
      const creationResult = await createMetadataField({
        ...formValues,
        objectMetadataId: activeObjectMetadataItem.id,
      });

      return createCleanUp(creationResult);
    }

    const {
      morphRelationObjectMetadataIds,
      targetFieldLabel,
      iconOnDestination,
      relationType,
    } = formValues;

    switch (true) {
      case morphRelationObjectMetadataIds.length > 1: {
        const creationResult = await createMetadataField({
          ...formValues,
          type: FieldMetadataType.MORPH_RELATION,
          objectMetadataId: activeObjectMetadataItem.id,
          isLabelSyncedWithName: false,
          morphRelationsCreationPayload: morphRelationObjectMetadataIds.map(
            (morphRelationObjectMetadataId: string) => ({
              type: relationType,
              targetObjectMetadataId: morphRelationObjectMetadataId,
              targetFieldLabel,
              targetFieldIcon: iconOnDestination,
            }),
          ),
        });
        return createCleanUp(creationResult);
      }
      case morphRelationObjectMetadataIds.length === 1: {
        const relationCreationPayload = {
          type: relationType,
          targetObjectMetadataId: morphRelationObjectMetadataIds[0],
          targetFieldLabel,
          targetFieldIcon: iconOnDestination,
        } satisfies RelationCreationPayload;

        const creationResult = await createMetadataField({
          ...formValues,
          type: FieldMetadataType.RELATION,
          objectMetadataId: activeObjectMetadataItem.id,
          relationCreationPayload,
        });

        return createCleanUp(creationResult);
      }
      default: {
        enqueueToast({
          status: 'error',
          children: t`Please select at least one destination object for this relation.`,
        });
        return setIsSaving(false);
      }
    }
  };

  return (
    <FormProvider // oxlint-disable-next-line react/jsx-props-no-spreading
      {...formConfig}
    >
      <SettingsPageLayout
        title={activeObjectMetadataItem.labelPlural}
        icon={
          <SettingsObjectNewFieldHeaderIcon
            objectMetadataItem={activeObjectMetadataItem}
          />
        }
        titleColor={themeCssVariables.font.color.tertiary}
        floatingContent={
          <SettingsDataModelNewFieldFormAi
            objectMetadataItem={activeObjectMetadataItem}
            fieldType={fieldType}
          />
        }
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
            children: activeObjectMetadataItem.labelPlural,
            href: getSettingsPath(SettingsPath.ObjectDetail, {
              objectNamePlural,
            }),
          },
          { children: t`New field` },
        ]}
        secondaryBar={
          <SettingsWizardStepBar
            label={t`New field`}
            onBack={() =>
              navigate(SettingsPath.ObjectDetail, { objectNamePlural })
            }
            trailing={
              <Button
                size="sm"
                onClick={formConfig.handleSubmit(handleSave)}
                disabled={!canSave || isSaving}
                variant="solid"
                color="accent"
              >{t`Save`}</Button>
            }
          />
        }
      >
        <SettingsPageContainer>
          {isMorphRelationField ? (
            <>
              <SettingsDataModelFieldRelationPreviewBanner
                objectNameSingular={activeObjectMetadataItem.nameSingular}
              />
              <Section.Root>
                <Section.Header
                  title={t`Type`}
                  description={t`What this field holds`}
                />
                <SettingsDataModelFieldTypeSelect
                  value={fieldType}
                  onChange={handleFieldTypeChange}
                  isLabelVisible={false}
                />
              </Section.Root>
              <Section.Root>
                <Section.Header
                  title={t`Relation`}
                  description={t`How ${activeObjectMetadataItem.labelPlural} connect to another object`}
                />
                <SettingsDataModelFieldRelationFormCard
                  existingFieldMetadataId=""
                  objectNameSingular={activeObjectMetadataItem.nameSingular}
                  sourceFieldNameInput={
                    <SettingsDataModelFieldIconLabelForm
                      maxLength={FIELD_NAME_MAXIMUM_LENGTH}
                      isCreationMode={true}
                    />
                  }
                />
              </Section.Root>
            </>
          ) : (
            <>
              <SettingsDataModelFieldPreviewBanner
                fieldType={fieldType}
                objectNameSingular={activeObjectMetadataItem.nameSingular}
              />
              <Section.Root>
                <Section.Header
                  title={t`Name and type`}
                  description={t`What this field is called and what it holds`}
                />
                <SettingsDataModelNewFieldNameAndTypeForm
                  fieldType={fieldType}
                  onFieldTypeChange={handleFieldTypeChange}
                />
              </Section.Root>
              {hasFieldTypeSettings(fieldType) && (
                <Section.Root>
                  <Section.Header
                    title={t`Customization`}
                    description={t`Customize field settings`}
                  />
                  <SettingsDataModelFieldSettingsFormCard
                    fieldType={fieldType}
                    existingFieldMetadataId=""
                    objectNameSingular={activeObjectMetadataItem.nameSingular}
                  />
                </Section.Root>
              )}
            </>
          )}
          <SettingsDataModelFieldFormulaSection
            objectMetadataItem={activeObjectMetadataItem}
            fieldType={fieldType}
          />
        </SettingsPageContainer>
      </SettingsPageLayout>
    </FormProvider>
  );
};
