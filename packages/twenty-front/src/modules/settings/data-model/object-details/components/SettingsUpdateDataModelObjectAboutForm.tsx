import { Button } from 'twenty-ui/primitives/input';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import {
  TRANSLATION_INTENT_MODAL_ID,
  type useSaveUpdateDataModelObjectAboutForm,
} from '@/settings/data-model/object-details/hooks/useSaveUpdateDataModelObjectAboutForm';
import { SettingsDataModelObjectAboutForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectAboutForm';
import { SettingsDataModelObjectFormAi } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectFormAi';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { createPortal } from 'react-dom';
import { FormProvider, type UseFormReturn } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';

type SettingsUpdateDataModelObjectAboutFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  formConfig: UseFormReturn<SettingsDataModelObjectAboutFormValues>;
  saveForm: ReturnType<typeof useSaveUpdateDataModelObjectAboutForm>;
  floatingContentElement: HTMLElement | null;
};

export const SettingsUpdateDataModelObjectAboutForm = ({
  objectMetadataItem,
  formConfig,
  saveForm,
  floatingContentElement,
}: SettingsUpdateDataModelObjectAboutFormProps) => {
  const { t } = useLingui();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);
  const readonly =
    isObjectMetadataReadOnly({
      objectMetadataItem,
    }) || isDDLLocked;

  const {
    handleSave,
    saveAsTranslation,
    handleRenameForAllLanguages,
    cancelPendingSave,
    currentLanguageLabel,
  } = saveForm;

  const submitForm = () => formConfig.handleSubmit(handleSave)();

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <SettingsDataModelObjectAboutForm
        onNewDirtyField={submitForm}
        disableEdition={readonly}
        objectMetadataItem={objectMetadataItem}
      />
      {!readonly &&
        isDefined(floatingContentElement) &&
        createPortal(
          <SettingsDataModelObjectFormAi
            objectMetadataItem={objectMetadataItem}
            onNewDirtyField={submitForm}
          />,
          floatingContentElement,
        )}
      <ConfirmationDialog
        dialogId={TRANSLATION_INTENT_MODAL_ID}
        title={t`Translate or rename?`}
        subtitle={t`You are editing the ${currentLanguageLabel} translation. Renaming instead changes the source label, for every language.`}
        confirmButtonText={t`Only in ${currentLanguageLabel}`}
        confirmButtonColor="accent"
        hideCancelButton
        onConfirmClick={saveAsTranslation}
        onClose={cancelPendingSave}
        AdditionalButtons={
          <Button
            fullWidth
            onClick={handleRenameForAllLanguages}
            variant="outline"
          >{t`Rename for all languages`}</Button>
        }
      />
    </FormProvider>
  );
};
