import { useLingui } from '@lingui/react/macro';
import { isUndefined } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_OBJECT_FORM_DEFINITION } from '@/settings/data-model/objects/forms/constants/SettingsObjectFormDefinition';
import { useFillObjectNamesFromLabels } from '@/settings/data-model/objects/forms/hooks/useFillObjectNamesFromLabels';
import { getObjectSettingsFormAiContext } from '@/settings/data-model/objects/forms/utils/getObjectSettingsFormAiContext';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

type SettingsDataModelObjectFormAiProps = {
  conflictingObjectMetadataItem?: EnrichedObjectMetadataItem;
  onNewDirtyField: () => void;
};

export const SettingsDataModelObjectFormAi = ({
  conflictingObjectMetadataItem,
  onNewDirtyField,
}: SettingsDataModelObjectFormAiProps) => {
  const { t } = useLingui();
  const { control, getValues, setValue } =
    useFormContext<SettingsDataModelObjectAboutFormValues>();
  useWatch({ control });
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const { fillObjectNamesFromLabels } = useFillObjectNamesFromLabels();

  const handleUpdate = (
    update: Partial<SettingsDataModelObjectAboutFormValues>,
  ) => {
    for (const [name, value] of typedObjectEntries(update)) {
      if (!isUndefined(value)) {
        setValue(name, value, { shouldDirty: true });
      }
    }

    const { labelSingular, labelPlural, isLabelSyncedWithName } = getValues();
    const hasNewLabel =
      isDefined(update.labelSingular) || isDefined(update.labelPlural);

    if (hasNewLabel && isLabelSyncedWithName) {
      fillObjectNamesFromLabels({ labelSingular, labelPlural });
    }

    onNewDirtyField();
  };

  return (
    <SettingsFormAi
      integration={buildSettingsFormAiIntegration<{
        values: SettingsDataModelObjectAboutFormValues;
      }>({
        definition: SETTINGS_OBJECT_FORM_DEFINITION,
        form: { values: getValues() },
        formType: SettingsFormAiFormType.OBJECT,
        examplePrompt: t`What should this object track?`,
        validationErrors: isDefined(conflictingObjectMetadataItem)
          ? [
              {
                field: 'labelSingular',
                message: t`An object with this name already exists`,
              },
            ]
          : [],
        context: getObjectSettingsFormAiContext({ objectMetadataItems }),
        onUpdate: handleUpdate,
      })}
    />
  );
};
