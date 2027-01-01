import { SETTINGS_FIELD_TYPE_CATEGORIES } from '@/settings/data-model/constants/SettingsFieldTypeCategories';
import { SETTINGS_FIELD_TYPE_CONFIGS } from '@/settings/data-model/constants/SettingsFieldTypeConfigs';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { isFieldTypeSupportedInSettings } from '@/settings/data-model/utils/isFieldTypeSupportedInSettings';
import { Select } from '@/ui/input/components/Select';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const EXCLUDED_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.NUMERIC,
  FieldMetadataType.ACTOR,
  FieldMetadataType.UUID,
  FieldMetadataType.RELATION,
  FieldMetadataType.ICON,
];

const SELECTABLE_FIELD_TYPES = Object.keys(SETTINGS_FIELD_TYPE_CONFIGS)
  .filter(isFieldTypeSupportedInSettings)
  .filter(
    (fieldType) =>
      !EXCLUDED_FIELD_TYPES.some(
        (excludedFieldType) => excludedFieldType === fieldType,
      ),
  );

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
    SELECTABLE_FIELD_TYPES.filter(
      (fieldType) =>
        SETTINGS_FIELD_TYPE_CONFIGS[fieldType].category === category,
    ).map((fieldType) => ({
      value: fieldType,
      Icon: SETTINGS_FIELD_TYPE_CONFIGS[fieldType].Icon,
      label: i18n._(
        fieldType === FieldMetadataType.MORPH_RELATION
          ? msg({ message: `Relation`, context: 'Field type' })
          : SETTINGS_FIELD_TYPE_CONFIGS[fieldType].label,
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
      value={isFieldTypeSupportedInSettings(value) ? value : undefined}
      options={options}
      onChange={onChange}
      withSearchInput
    />
  );
};
