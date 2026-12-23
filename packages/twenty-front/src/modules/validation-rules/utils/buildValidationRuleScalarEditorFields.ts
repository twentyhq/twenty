import { type MessageDescriptor } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  compositeTypeDefinitions,
  type FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { COMPOSITE_FIELD_SUB_FIELD_LABEL_MESSAGES } from '@/settings/data-model/constants/CompositeFieldSubFieldLabelMessages';
import { VALIDATION_RULE_EDITOR_DEFAULT_OBJECT_ICON } from '@/validation-rules/constants/ValidationRuleEditorDefaultObjectIcon';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { type ValidationRuleEditorObject } from '@/validation-rules/types/ValidationRuleEditorObject';

const DEFAULT_FIELD_ICON = 'IconListSearch';

const COMPOSITE_SUBFIELD_LABELS_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, Record<string, MessageDescriptor>>
> = COMPOSITE_FIELD_SUB_FIELD_LABEL_MESSAGES;

const getCompositeSubfieldLabel = ({
  fieldMetadataType,
  subfieldName,
}: {
  fieldMetadataType: FieldMetadataType;
  subfieldName: string;
}): string => {
  const subfieldLabel =
    COMPOSITE_SUBFIELD_LABELS_BY_FIELD_TYPE[fieldMetadataType]?.[subfieldName];

  return isDefined(subfieldLabel) ? t(subfieldLabel) : subfieldName;
};

export const buildValidationRuleScalarEditorFields = ({
  fieldMetadataItem,
  objectMetadataItem,
  pathPrefix,
  parentLabel,
  readsRelatedRecord,
}: {
  fieldMetadataItem: Pick<
    FieldMetadataItem,
    'name' | 'type' | 'label' | 'icon' | 'options' | 'isSystem'
  >;
  objectMetadataItem: Pick<
    ValidationRuleEditorObject,
    'labelSingular' | 'icon'
  >;
  pathPrefix: string;
  parentLabel: string | null;
  readsRelatedRecord: boolean;
}): ValidationRuleEditorField[] => {
  const compositeType = compositeTypeDefinitions.get(fieldMetadataItem.type);
  const path = `${pathPrefix}${fieldMetadataItem.name}`;
  const iconName = isNonEmptyString(fieldMetadataItem.icon)
    ? fieldMetadataItem.icon
    : DEFAULT_FIELD_ICON;

  const field: ValidationRuleEditorField = {
    path,
    label: fieldMetadataItem.label,
    parentLabel,
    iconName,
    type: fieldMetadataItem.type,
    objectLabelSingular: objectMetadataItem.labelSingular,
    objectIconName: isNonEmptyString(objectMetadataItem.icon)
      ? objectMetadataItem.icon
      : VALIDATION_RULE_EDITOR_DEFAULT_OBJECT_ICON,
    selectOptionValues:
      fieldMetadataItem.options?.map((option) => option.value) ?? [],
    isSystem: fieldMetadataItem.isSystem ?? false,
    hasMembers: isDefined(compositeType),
    readsRelatedRecord,
  };

  const subfields: ValidationRuleEditorField[] = (
    compositeType?.properties ?? []
  ).map((property) => ({
    ...field,
    path: `${path}.${property.name}`,
    label: getCompositeSubfieldLabel({
      fieldMetadataType: fieldMetadataItem.type,
      subfieldName: property.name,
    }),
    parentLabel: isDefined(parentLabel)
      ? `${parentLabel} › ${fieldMetadataItem.label}`
      : fieldMetadataItem.label,
    type: property.type,
    selectOptionValues: [],
    hasMembers: false,
  }));

  return [field, ...subfields];
};
