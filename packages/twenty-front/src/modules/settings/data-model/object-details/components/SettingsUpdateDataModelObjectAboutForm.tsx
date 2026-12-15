import { Button } from 'twenty-ui/primitives/input';
import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import {
  TRANSLATION_INTENT_MODAL_ID,
  type useSaveUpdateDataModelObjectAboutForm,
} from '@/settings/data-model/object-details/hooks/useSaveUpdateDataModelObjectAboutForm';
import { SettingsDataModelObjectAboutForm } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectAboutForm';
import { SettingsDataModelObjectFormAi } from '@/settings/data-model/objects/forms/components/SettingsDataModelObjectFormAi';
import { getConflictingObjectMetadataItem } from '@/settings/data-model/utils/getConflictingObjectMetadataItem';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { currentFocusIdSelector } from '@/ui/utilities/focus/states/currentFocusIdSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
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
  const store = useStore();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);
  const readonly =
    isObjectMetadataReadOnly({
      objectMetadataItem,
    }) || isDDLLocked;

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const [nameSingular, namePlural] = formConfig.watch([
    'nameSingular',
    'namePlural',
  ]);
  const conflictingObjectMetadataItem = getIsMetadataItemCustom(
    objectMetadataItem,
  )
    ? getConflictingObjectMetadataItem({
        objectMetadataItems,
        nameSingular,
        namePlural,
        excludeObjectId: objectMetadataItem.id,
      })
    : undefined;

  const {
    handleSave,
    saveAsTranslation,
    handleRenameForAllLanguages,
    cancelPendingSave,
    currentLanguageLabel,
  } = saveForm;

  const submitForm = () => formConfig.handleSubmit(handleSave)();

  const submitFormUnlessTyping = ({
    hadUnsavedChanges,
  }: {
    hadUnsavedChanges: boolean;
  }) => {
    const isTextFieldFocused = store
      .get(currentFocusIdSelector.atom)
      ?.startsWith(`${objectMetadataItem.id}-`);

    if (!hadUnsavedChanges || !isTextFieldFocused) {
      submitForm();
    }
  };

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
            conflictingObjectMetadataItem={conflictingObjectMetadataItem}
            onNewDirtyField={submitFormUnlessTyping}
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
