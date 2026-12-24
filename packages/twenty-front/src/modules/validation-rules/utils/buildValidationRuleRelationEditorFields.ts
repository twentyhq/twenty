import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { VALIDATION_RULE_EDITOR_DEFAULT_OBJECT_ICON } from '@/validation-rules/constants/ValidationRuleEditorDefaultObjectIcon';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { type ValidationRuleEditorObject } from '@/validation-rules/types/ValidationRuleEditorObject';
import { buildValidationRuleScalarEditorFields } from '@/validation-rules/utils/buildValidationRuleScalarEditorFields';

export const buildValidationRuleRelationEditorFields = ({
  relation: { name, label, icon, isSystem },
  objectMetadataItem,
  targetObjectMetadataItem,
}: {
  relation: {
    name: string;
    label: string;
    icon?: string | null;
    isSystem?: boolean | null;
  };
  objectMetadataItem: Pick<
    ValidationRuleEditorObject,
    'labelSingular' | 'icon'
  >;
  targetObjectMetadataItem: ValidationRuleEditorObject | undefined;
}): ValidationRuleEditorField[] => {
  const relationField: ValidationRuleEditorField = {
    path: name,
    label,
    parentLabel: null,
    iconName:
      [icon, targetObjectMetadataItem?.icon].find(isNonEmptyString) ??
      VALIDATION_RULE_EDITOR_DEFAULT_OBJECT_ICON,
    type: FieldMetadataType.RELATION,
    objectLabelSingular: objectMetadataItem.labelSingular,
    objectIconName: isNonEmptyString(objectMetadataItem.icon)
      ? objectMetadataItem.icon
      : VALIDATION_RULE_EDITOR_DEFAULT_OBJECT_ICON,
    selectOptionValues: [],
    isSystem: isSystem ?? false,
    hasMembers: isDefined(targetObjectMetadataItem),
    readsRelatedRecord: true,
  };

  if (!isDefined(targetObjectMetadataItem)) {
    return [relationField];
  }

  const targetFields = targetObjectMetadataItem.fields
    .filter(
      (targetField) =>
        targetField.isActive &&
        targetField.type !== FieldMetadataType.RELATION &&
        targetField.type !== FieldMetadataType.MORPH_RELATION,
    )
    .flatMap((targetField) =>
      buildValidationRuleScalarEditorFields({
        fieldMetadataItem: targetField,
        objectMetadataItem: targetObjectMetadataItem,
        pathPrefix: `${name}.`,
        parentLabel: label,
        readsRelatedRecord: true,
      }),
    );

  return [relationField, ...targetFields];
};
