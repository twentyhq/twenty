import { useLingui } from '@lingui/react/macro';
import { isUndefined } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { useFillObjectNamesFromLabels } from '@/settings/data-model/objects/forms/hooks/useFillObjectNamesFromLabels';
import {
  buildObjectSettingsFormAiIntegration,
  type ObjectSettingsFormAiValues,
} from '@/settings/data-model/objects/forms/utils/buildObjectSettingsFormAiIntegration';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type SettingsDataModelObjectFormAiProps = {
  objectMetadataItem?: EnrichedObjectMetadataItem;
  conflictingObjectMetadataItem?: EnrichedObjectMetadataItem;
  onNewDirtyField: (params: { hadUnsavedChanges: boolean }) => void;
};

export const SettingsDataModelObjectFormAi = ({
  objectMetadataItem,
  conflictingObjectMetadataItem,
  onNewDirtyField,
}: SettingsDataModelObjectFormAiProps) => {
  const { t } = useLingui();
  const { control, getFieldState, getValues, setValue } =
    useFormContext<SettingsDataModelObjectAboutFormValues>();
  useWatch({ control });
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const { fillObjectNamesFromLabels } = useFillObjectNamesFromLabels();

  const handleUpdate = (update: Partial<ObjectSettingsFormAiValues>) => {
    const hadUnsavedChanges = typedObjectEntries(getValues()).some(
      ([name]) => getFieldState(name).isDirty,
    );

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

    onNewDirtyField({ hadUnsavedChanges });
  };

  return (
    <SettingsFormAi
      integration={buildObjectSettingsFormAiIntegration({
        objectMetadataItems,
        existingObject: isDefined(objectMetadataItem)
          ? {
              id: objectMetadataItem.id,
              isCustom: getIsMetadataItemCustom(objectMetadataItem),
              isLabelSyncedWithName: getValues('isLabelSyncedWithName'),
            }
          : undefined,
        values: getValues(),
        validationErrors: isDefined(conflictingObjectMetadataItem)
          ? [
              {
                field: 'labelSingular',
                message: t`An object with this name already exists`,
              },
            ]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
