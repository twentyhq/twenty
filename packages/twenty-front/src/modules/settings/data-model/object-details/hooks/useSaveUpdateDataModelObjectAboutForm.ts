import { useApolloClient } from '@apollo/client/react';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useUpdateOneObjectMetadataItem } from '@/object-metadata/hooks/useUpdateOneObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { computeUpdatedNavigationMemorizedUrlAfterObjectNamePluralChange } from '@/settings/data-model/object-details/utils/computeUpdatedNavigationMemorizedUrlAfterObjectNamePluralChange';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { navigationMemorizedUrlState } from '@/ui/navigation/states/navigationMemorizedUrlState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useState } from 'react';
import { type UseFormReturn } from 'react-hook-form';
import { TRANSLATABLE_PROPERTIES_BY_METADATA_NAME } from 'twenty-shared/i18n';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';
import { getObjectColorWithFallback } from '@/object-metadata/utils/getObjectColorWithFallback';
import { useLocaleOptions } from '@/localization/hooks/useLocaleOptions';
import { MetadataTranslationsDocument } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { updatedObjectNamePluralState } from '@/settings/data-model/object-details/states/updatedObjectNamePluralState';

export const TRANSLATION_INTENT_MODAL_ID =
  'object-label-translation-intent-modal';

const OBJECT_TRANSLATABLE_PROPERTIES =
  TRANSLATABLE_PROPERTIES_BY_METADATA_NAME.objectMetadata;

type ObjectTranslatableProperty =
  (typeof OBJECT_TRANSLATABLE_PROPERTIES)[number];

export const useSaveUpdateDataModelObjectAboutForm = ({
  objectMetadataItem,
  formConfig,
  readonly,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  formConfig: UseFormReturn<SettingsDataModelObjectAboutFormValues>;
  readonly: boolean;
}) => {
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const isCustomObject = getIsMetadataItemCustom(objectMetadataItem);
  const navigate = useNavigateSettings();
  const setUpdatedObjectNamePlural = useSetAtomState(
    updatedObjectNamePluralState,
  );
  const setNavigationMemorizedUrl = useSetAtomState(
    navigationMemorizedUrlState,
  );
  const { updateOneObjectMetadataItem } = useUpdateOneObjectMetadataItem();
  const apolloClient = useApolloClient();
  const { openDialog, closeDialog } = useDialog();
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentLocale = currentWorkspaceMember?.locale ?? SOURCE_LOCALE;
  const localeOptions = useLocaleOptions();
  const currentLanguageLabel =
    localeOptions.find(({ value }) => value === currentLocale)?.label ??
    currentLocale;
  const [pendingFormValues, setPendingFormValues] =
    useState<SettingsDataModelObjectAboutFormValues | null>(null);

  const { description, icon, isLabelSyncedWithName, namePlural, nameSingular } =
    objectMetadataItem;

  const isFieldDirty = (
    fieldName: keyof SettingsDataModelObjectAboutFormValues,
  ) => formConfig.getFieldState(fieldName).isDirty;

  const pickDirtyTranslatableProperties = (): ObjectTranslatableProperty[] =>
    OBJECT_TRANSLATABLE_PROPERTIES.filter(isFieldDirty);

  // Only dirty fields are sent: untouched values hold viewer-locale labels, and sending them back would turn a translation into a rename
  const pickDirtyValues = (
    formValues: SettingsDataModelObjectAboutFormValues,
  ): Partial<SettingsDataModelObjectAboutFormValues> => {
    const dirtyValues = Object.fromEntries(
      typedObjectEntries(formValues).filter(([fieldName]) =>
        isFieldDirty(fieldName),
      ),
    ) as Partial<SettingsDataModelObjectAboutFormValues>;

    if (isCustomObject) {
      return dirtyValues;
    }

    const {
      nameSingular: _nameSingular,
      namePlural: _namePlural,
      isLabelSyncedWithName: _isLabelSyncedWithName,
      color: _color,
      ...dirtyValuesWithoutNames
    } = dirtyValues;

    return dirtyValuesWithoutNames;
  };

  const saveAsRename = async (
    formValues: SettingsDataModelObjectAboutFormValues,
  ) => {
    const objectNamePluralForRedirection =
      formValues.namePlural ?? objectMetadataItem.namePlural;

    setUpdatedObjectNamePlural(objectNamePluralForRedirection);
    const updateResult = await updateOneObjectMetadataItem({
      idToUpdate: objectMetadataItem.id,
      updatePayload: pickDirtyValues(formValues),
    });

    if (updateResult.status === 'failed') {
      return;
    }

    const updatedObject = updateResult.response;
    const valuesChangedDuringSave = typedObjectEntries(
      formConfig.getValues(),
    ).filter(([fieldName, value]) => value !== formValues[fieldName]);

    if (formValues.isLabelSyncedWithName !== isLabelSyncedWithName) {
      formConfig.reset({
        description,
        icon: icon ?? undefined,
        isLabelSyncedWithName: formValues.isLabelSyncedWithName,
        labelPlural: updatedObject?.data?.updateOneObject.labelPlural,
        labelSingular: updatedObject?.data?.updateOneObject.labelSingular,
        namePlural: updatedObject?.data?.updateOneObject.namePlural,
        nameSingular: updatedObject?.data?.updateOneObject.nameSingular,
        ...(isCustomObject
          ? {
              color: getObjectColorWithFallback({
                ...objectMetadataItem,
                color:
                  updatedObject?.data?.updateOneObject.color ??
                  objectMetadataItem.color,
              }),
            }
          : {}),
      });
    } else {
      formConfig.reset(formValues);
    }

    for (const [fieldName, value] of valuesChangedDuringSave) {
      formConfig.setValue(fieldName, value, { shouldDirty: true });
    }

    navigate(SettingsPath.ObjectDetail, {
      objectNamePlural: objectNamePluralForRedirection,
    });

    const updatedObjectNamePlural =
      updatedObject?.data?.updateOneObject.namePlural;

    if (!isDefined(updatedObjectNamePlural)) {
      return;
    }

    setNavigationMemorizedUrl((previousNavigationMemorizedUrl) =>
      computeUpdatedNavigationMemorizedUrlAfterObjectNamePluralChange(
        previousNavigationMemorizedUrl,
        objectMetadataItem.namePlural,
        updatedObjectNamePlural,
      ),
    );
  };

  const handleSave = async (
    formValues: SettingsDataModelObjectAboutFormValues,
  ) => {
    if (readonly) {
      return;
    }

    const hasDirtyField = typedObjectEntries(formValues).some(([fieldName]) =>
      isFieldDirty(fieldName),
    );

    if (!hasDirtyField) {
      return;
    }

    const dirtyTranslatableProperties = pickDirtyTranslatableProperties();

    // A label seen through a translation is ambiguous: fix the translation, or rename for every language?
    if (
      dirtyTranslatableProperties.length > 0 &&
      currentLocale !== SOURCE_LOCALE
    ) {
      const { data } = await apolloClient.query({
        query: MetadataTranslationsDocument,
        variables: {
          input: {
            objectMetadataId: objectMetadataItem.id,
            locale: currentLocale,
          },
        },
        fetchPolicy: 'network-only',
      });

      const isEditingThroughTranslation = dirtyTranslatableProperties.some(
        (property) => {
          const row = data?.metadataTranslations.find(
            (translation) => translation.property === property,
          );

          return isDefined(row) && row.value !== row.canonicalValue;
        },
      );

      if (isEditingThroughTranslation) {
        setPendingFormValues(formValues);
        openDialog(TRANSLATION_INTENT_MODAL_ID);
        return;
      }
    }

    await saveAsRename(formValues);
  };

  const saveAsTranslation = async () => {
    if (!isDefined(pendingFormValues)) {
      return;
    }

    const dirtyTranslatableProperties = pickDirtyTranslatableProperties();
    const translations = dirtyTranslatableProperties.map((property) => ({
      locale: currentLocale,
      property,
      value: pendingFormValues[property] ?? null,
    }));
    // With label/name sync on, the names derive from the translated label, and a translation must not rename the API
    const isPendingLabelSyncedWithName =
      pendingFormValues.isLabelSyncedWithName ?? isLabelSyncedWithName;
    const syncDerivedNameProperties: readonly string[] =
      isPendingLabelSyncedWithName ? ['nameSingular', 'namePlural'] : [];
    const dirtyNonTranslatableValues = Object.fromEntries(
      Object.entries(pickDirtyValues(pendingFormValues)).filter(
        ([key]) =>
          !(OBJECT_TRANSLATABLE_PROPERTIES as readonly string[]).includes(
            key,
          ) && !syncDerivedNameProperties.includes(key),
      ),
    );

    const updateResult = await updateOneObjectMetadataItem({
      idToUpdate: objectMetadataItem.id,
      updatePayload: { ...dirtyNonTranslatableValues, translations },
    });

    closeDialog(TRANSLATION_INTENT_MODAL_ID);
    setPendingFormValues(null);

    if (updateResult.status === 'successful') {
      // Reflect the unchanged API names, not the ones sync derived from the translated label
      formConfig.reset(
        isPendingLabelSyncedWithName
          ? { ...pendingFormValues, nameSingular, namePlural }
          : pendingFormValues,
      );
    }
  };

  const handleRenameForAllLanguages = async () => {
    if (!isDefined(pendingFormValues)) {
      return;
    }

    const formValues = pendingFormValues;

    closeDialog(TRANSLATION_INTENT_MODAL_ID);
    setPendingFormValues(null);
    await saveAsRename(formValues);
  };

  const cancelPendingSave = () => {
    setPendingFormValues(null);
    formConfig.reset();
  };

  return {
    handleSave,
    saveAsTranslation,
    handleRenameForAllLanguages,
    cancelPendingSave,
    currentLanguageLabel,
  };
};
