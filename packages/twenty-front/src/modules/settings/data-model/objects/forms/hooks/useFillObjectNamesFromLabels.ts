import { useFormContext } from 'react-hook-form';

import { computeMetadataNamesFromLabels } from '@/object-metadata/utils/computeMetadataNamesFromLabels';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';

export const useFillObjectNamesFromLabels = () => {
  const { setValue } = useFormContext<SettingsDataModelObjectAboutFormValues>();

  const fillObjectNamesFromLabels = ({
    labelSingular,
    labelPlural,
  }: {
    labelSingular: string;
    labelPlural: string;
  }) => {
    const { nameSingular, namePlural } = computeMetadataNamesFromLabels(
      labelSingular,
      labelPlural,
    );

    setValue('nameSingular', nameSingular, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue('namePlural', namePlural, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return { fillObjectNamesFromLabels };
};
