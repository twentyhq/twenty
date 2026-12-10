import { SETTINGS_FIELD_TYPE_CATEGORIES } from '@/settings/data-model/constants/SettingsFieldTypeCategories';
import { SETTINGS_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsFieldTypeConfigs';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { isSettingsFieldType } from '@/settings/data-model/utils/isSettingsFieldType';
import { Select } from '@/ui/input/components/Select';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const EXCLUDED_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.NUMERIC,
  FieldMetadataType.ACTOR,
  FieldMetadataType.UUID,
  FieldMetadataType.RELATION,
];

type SettingsDataModelFieldTypeSelectProps = {
  value: FieldMetadataType;
  onChange: (fieldType: SettingsFieldType) => void;
  isLabelVisible?: boolean;
};

export const SettingsDataModelFieldTypeSelect = ({
  value,
  onChange,
  isLabelVisible = true,
}: SettingsDataModelFieldTypeSelectProps) => {
  const { i18n, t } = useLingui();

  const options = SETTINGS_FIELD_TYPE_CATEGORIES.flatMap((category) =>
    Object.entries(SETTINGS_FIELD_TYPE_CONFIGS).flatMap(
      ([fieldType, config]) =>
        isSettingsFieldType(fieldType) &&
        config.category === category &&
        !EXCLUDED_FIELD_TYPES.some(
          (excludedFieldType) => excludedFieldType === fieldType,
        )
          ? [
              {
                value: fieldType,
                Icon: config.Icon,
                label: i18n._(
                  fieldType === FieldMetadataType.MORPH_RELATION
                    ? msg({ message: `Relation`, context: 'Field type' })
                    : config.label,
                ),
              },
            ]
          : [],
    ),
  );

  return (
    <Select<SettingsFieldType>
      dropdownId="new-field-type-select"
      label={isLabelVisible ? t`Type` : undefined}
      ariaLabel={t`Type`}
      fullWidth
      dropdownWidthAuto
      value={isSettingsFieldType(value) ? value : undefined}
      options={options}
      onChange={onChange}
      withSearchInput
    />
  );
};
