import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { useSaveUpdateDataModelObjectAboutForm } from '@/settings/data-model/object-details/hooks/useSaveUpdateDataModelObjectAboutForm';
import { SettingsDataModelObjectApiNamesForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectApiNamesForm';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FormProvider, type UseFormReturn } from 'react-hook-form';

type SettingsUpdateDataModelObjectApiNamesFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  formConfig: UseFormReturn<SettingsDataModelObjectAboutFormValues>;
};

export const SettingsUpdateDataModelObjectApiNamesForm = ({
  objectMetadataItem,
  formConfig,
}: SettingsUpdateDataModelObjectApiNamesFormProps) => {
  const isDDLLocked = useAtomStateValue(isDDLLockedState);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const isCustomObject = getIsMetadataItemCustom(objectMetadataItem);
  const readonly =
    isObjectMetadataReadOnly({ objectMetadataItem }) || isDDLLocked;

  const { handleSave } = useSaveUpdateDataModelObjectAboutForm({
    objectMetadataItem,
    formConfig,
    readonly,
  });

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <SettingsDataModelObjectApiNamesForm
        disableEdition={readonly || !isCustomObject}
        isSyncSwitchShown={isCustomObject}
        objectMetadataItem={objectMetadataItem}
        onNewDirtyField={() => formConfig.handleSubmit(handleSave)()}
      />
    </FormProvider>
  );
};
