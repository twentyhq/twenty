import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useFormContext } from 'react-hook-form';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsPreviewBanner } from '@/settings/components/SettingsPreviewBanner';
import { SettingsDataModelFieldPreviewWidget } from '@/settings/data-model/fields/preview/components/SettingsDataModelFieldPreviewWidget';
import { type SettingsDataModelFieldEditFormValues } from '@/settings/data-model/types/SettingsDataModelFieldEditFormValues';
import { isFieldTypeSupportedInSettings } from '@/settings/data-model/utils/isFieldTypeSupportedInSettings';
import { FieldMetadataType } from '~/generated-metadata/graphql';

type PreviewFieldMetadataItem = Pick<
  FieldMetadataItem,
  'icon' | 'label' | 'type' | 'defaultValue' | 'options' | 'settings'
>;

const getPreviewFieldMetadataItem = ({
  fieldType,
  label,
  icon,
  defaultValue,
  settings,
  options,
  numberFallbackLabel,
}: {
  fieldType: FieldMetadataType;
  label: FieldMetadataItem['label'];
  icon: FieldMetadataItem['icon'];
  defaultValue: FieldMetadataItem['defaultValue'];
  settings: SettingsDataModelFieldEditFormValues['settings'];
  options: FieldMetadataItem['options'];
  numberFallbackLabel: string;
}): PreviewFieldMetadataItem => {
  switch (fieldType) {
    case FieldMetadataType.ADDRESS:
      return {
        type: fieldType,
        label,
        icon,
        settings: { subFields: settings?.subFields },
      };
    case FieldMetadataType.BOOLEAN:
      return { type: fieldType, label, icon, defaultValue };
    case FieldMetadataType.DATE:
    case FieldMetadataType.DATE_TIME:
      return {
        type: fieldType,
        label,
        icon,
        settings: {
          displayFormat: settings?.displayFormat,
          customUnicodeDateFormat: settings?.customUnicodeDateFormat,
        },
      };
    case FieldMetadataType.NUMBER:
      return {
        type: fieldType,
        label: isNonEmptyString(label) ? label : numberFallbackLabel,
        icon,
        settings: settings ?? null,
      };
    case FieldMetadataType.PHONES:
      return { type: fieldType, label, icon, settings: settings ?? null };
    case FieldMetadataType.SELECT:
    case FieldMetadataType.MULTI_SELECT:
      return { type: fieldType, label, icon, defaultValue, options };
    case FieldMetadataType.TEXT:
      return { type: fieldType, label, icon, settings };
    default:
      return { type: fieldType, label, icon, defaultValue, settings };
  }
};

type SettingsDataModelFieldPreviewBannerProps = {
  fieldType: FieldMetadataType;
  objectNameSingular: string;
};

export const SettingsDataModelFieldPreviewBanner = ({
  fieldType,
  objectNameSingular,
}: SettingsDataModelFieldPreviewBannerProps) => {
  const { t } = useLingui();
  const { watch } = useFormContext<SettingsDataModelFieldEditFormValues>();

  if (
    fieldType === FieldMetadataType.ACTOR ||
    !isFieldTypeSupportedInSettings(fieldType)
  ) {
    return null;
  }

  return (
    <SettingsPreviewBanner key={fieldType}>
      <SettingsDataModelFieldPreviewWidget
        fieldMetadataItem={getPreviewFieldMetadataItem({
          fieldType,
          label: watch('label'),
          icon: watch('icon'),
          defaultValue: watch('defaultValue'),
          settings: watch('settings'),
          options: watch('options'),
          numberFallbackLabel: t`New Field`,
        })}
        objectNameSingular={objectNameSingular}
      />
    </SettingsPreviewBanner>
  );
};
