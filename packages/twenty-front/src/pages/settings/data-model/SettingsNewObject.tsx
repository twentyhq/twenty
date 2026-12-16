import { useCreateOneObjectMetadataItem } from '@/object-metadata/hooks/useCreateOneObjectMetadataItem';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SETTINGS_OBJECT_MODEL_IS_LABEL_SYNCED_WITH_NAME_LABEL_DEFAULT_VALUE } from '@/settings/constants/SettingsObjectModel';
import { SettingsAdvancedSections } from '@/settings/advanced-sections/components/SettingsAdvancedSections';
import { SettingsDataModelObjectAboutForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectAboutForm';
import { SettingsDataModelObjectFormAi } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectFormAi';
import { SettingsDataModelObjectApiNamesForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectApiNamesForm';
import { getConflictingObjectMetadataItem } from '@/settings/data-model/utils/getConflictingObjectMetadataItem';
import {
  type SettingsDataModelObjectAboutFormValues,
  settingsDataModelObjectAboutFormSchema,
} from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { Section } from 'twenty-ui/components/layout';

export const SettingsNewObject = () => {
  const { t } = useLingui();
  const navigate = useNavigateSettings();
  const [isLoading, setIsLoading] = useState(false);
  const { createOneObjectMetadataItem } = useCreateOneObjectMetadataItem();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const formConfig = useForm<SettingsDataModelObjectAboutFormValues>({
    mode: 'onChange',
    resolver: zodResolver(settingsDataModelObjectAboutFormSchema),
    defaultValues: {
      color: 'gray',
      isLabelSyncedWithName:
        SETTINGS_OBJECT_MODEL_IS_LABEL_SYNCED_WITH_NAME_LABEL_DEFAULT_VALUE,
    },
  });

  const nameSingular = formConfig.watch('nameSingular');
  const namePlural = formConfig.watch('namePlural');
  const isLabelSyncedWithName = formConfig.watch('isLabelSyncedWithName');

  const conflictingObjectMetadataItem = getConflictingObjectMetadataItem({
    objectMetadataItems,
    nameSingular,
    namePlural,
  });

  const hasNameConflict = isDefined(conflictingObjectMetadataItem);

  const { isValid, isSubmitting, errors } = formConfig.formState;
  const canSave = isValid && !isSubmitting && !hasNameConflict && !isDDLLocked;

  const handleSave = async (
    formValues: SettingsDataModelObjectAboutFormValues,
  ) => {
    setIsLoading(true);

    const result = await createOneObjectMetadataItem(formValues);

    if (result.status === 'successful') {
      const response = result.response.data;
      navigate(
        response ? SettingsPath.ObjectDetail : SettingsPath.Objects,
        response
          ? { objectNamePlural: response.createOneObject.namePlural }
          : undefined,
      );
    }

    setIsLoading(false);
  };

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <SettingsPageLayout
        title={t`New Object`}
        links={[
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t`Objects`,
            href: getSettingsPath(SettingsPath.Objects),
          },
          { children: t`New` },
        ]}
        actionButton={
          <SaveAndCancelButtons
            isSaveDisabled={!canSave}
            isLoading={isLoading}
            isCancelDisabled={isSubmitting}
            onCancel={() => navigate(SettingsPath.Objects)}
            onSave={formConfig.handleSubmit(handleSave)}
          />
        }
        floatingContent={
          <SettingsDataModelObjectFormAi
            conflictingObjectMetadataItem={
              !isLoading ? conflictingObjectMetadataItem : undefined
            }
            onNewDirtyField={() => formConfig.trigger()}
          />
        }
      >
        <SettingsPageContainer>
          <Section.Root>
            <Section.Header
              title={t`About`}
              description={t`Define the name and description of your object`}
            />
            <SettingsDataModelObjectAboutForm
              onNewDirtyField={() => formConfig.trigger()}
              conflictingObjectMetadataItem={
                !isLoading ? conflictingObjectMetadataItem : undefined
              }
            />
          </Section.Root>
          <SettingsAdvancedSections
            sectionLabels={[t`API names`]}
            hasError={
              !isLabelSyncedWithName &&
              (isDefined(errors.nameSingular) || isDefined(errors.namePlural))
            }
          >
            <Section.Root>
              <Section.Header
                title={t`API names`}
                description={t`How this object is named in the API`}
              />
              <SettingsDataModelObjectApiNamesForm
                onNewDirtyField={() => formConfig.trigger()}
              />
            </Section.Root>
          </SettingsAdvancedSections>
        </SettingsPageContainer>
      </SettingsPageLayout>
    </FormProvider>
  );
};
