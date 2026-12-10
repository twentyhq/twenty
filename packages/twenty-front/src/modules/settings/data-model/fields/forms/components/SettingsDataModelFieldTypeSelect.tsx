import { SETTINGS_FIELD_TYPE_CATEGORIES } from '@/settings/data-model/constants/SettingsFieldTypeCategories';
import { SETTINGS_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsFieldTypeConfigs';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { Select } from '@/ui/input/components/Select';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const EXCLUDED_FIELD_TYPES: string[] = [
  FieldMetadataType.NUMERIC,
  FieldMetadataType.ACTOR,
  FieldMetadataType.UUID,
  FieldMetadataType.RELATION,
];

type SettingsDataModelFieldTypeSelectProps = {
  value: SettingsFieldType;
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
    Object.entries(SETTINGS_FIELD_TYPE_CONFIGS)
      .filter(
        ([fieldType, config]) =>
          config.category === category &&
          !EXCLUDED_FIELD_TYPES.includes(fieldType),
      )
      .map(([fieldType, config]) => ({
        value: fieldType as SettingsFieldType,
        Icon: config.Icon,
        label: i18n._(
          fieldType === FieldMetadataType.MORPH_RELATION
            ? msg({ message: `Relation`, context: 'Field type' })
            : config.label,
        ),
      })),
  );

  return (
    <Select<SettingsFieldType>
      dropdownId="new-field-type-select"
      label={isLabelVisible ? t`Type` : undefined}
      ariaLabel={t`Type`}
      fullWidth
      dropdownWidthAuto
      value={value}
      options={options}
      onChange={onChange}
      withSearchInput
    />
  );
};
