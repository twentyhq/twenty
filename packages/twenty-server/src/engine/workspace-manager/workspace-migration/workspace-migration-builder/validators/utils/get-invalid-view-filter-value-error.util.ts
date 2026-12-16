import { FieldMetadataType, type ViewFilterOperand } from 'twenty-shared/types';
import {
  getFilterValueValidationIssue,
  isDefined,
} from 'twenty-shared/utils';

import { getEffectiveFilterFieldType } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-effective-filter-field-type.util';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';
import { getInvalidViewFilterValueErrorFromIssue } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error-from-issue.util';

export const getInvalidViewFilterValueError = ({
  operand,
  fieldType,
  subFieldName,
  relationTargetFieldType,
  value,
}: {
  operand: ViewFilterOperand;
  fieldType: FieldMetadataType;
  subFieldName: string | null | undefined;
  relationTargetFieldType: FieldMetadataType | undefined;
  value: ViewFilterValue;
}) => {
  const issue = getFilterValueValidationIssue({
    fieldType: getEffectiveFilterFieldType({
      fieldType,
      relationTargetFieldType,
    }),
    operand,
    subFieldName,
    value,
  });

  return isDefined(issue)
    ? getInvalidViewFilterValueErrorFromIssue(issue)
    : undefined;
};
