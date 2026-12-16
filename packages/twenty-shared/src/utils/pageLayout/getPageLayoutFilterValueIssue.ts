import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type PageLayoutFilterType } from '@/types/PageLayoutFilterType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { isRecordFilterOperandExpectingValue } from '@/utils/filter/isRecordFilterOperandExpectingValue';
import { arrayOfUuidOrVariableSchema } from '@/utils/filter/utils/validation-schemas/arrayOfUuidsOrVariablesSchema';
import {
  type FilterValueValidationIssue,
  getFilterValueValidationIssue,
} from '@/utils/filter/utils/validation-schemas/getFilterValueValidationIssue';
import { instantFilterValueSchema } from '@/utils/filter/utils/validation-schemas/filterValueScalarSchemas';
import { jsonRelationFilterValueSchema } from '@/utils/filter/utils/validation-schemas/jsonRelationFilterValueSchema';
import { getPageLayoutFilterOperands } from '@/utils/pageLayout/getPageLayoutFilterOperands';
import { isDefined } from '@/utils/validation/isDefined';
import { isValidUuid } from '@/utils/validation/isValidUuid';

export type PageLayoutFilterValueIssue =
  | { code: 'UNSUPPORTED_OPERAND'; supportedOperands: ViewFilterOperand[] }
  | {
      code: 'INVALID_VALUE';
      filterValueValidationIssue: FilterValueValidationIssue;
    }
  | { code: 'VALUE_ON_EMPTINESS_OPERAND' }
  | { code: 'CURRENT_RECORD_SELECTED' }
  | { code: 'NOT_RECORD_IDS' }
  | { code: 'CURRENT_WORKSPACE_MEMBER_ON_OTHER_OBJECT' };

const FIELD_TYPE_BY_PAGE_LAYOUT_FILTER_TYPE: Record<
  PageLayoutFilterType,
  FieldMetadataType
> = {
  DATE: FieldMetadataType.DATE,
  SELECT: FieldMetadataType.SELECT,
  RELATION: FieldMetadataType.RELATION,
  NUMBER: FieldMetadataType.NUMBER,
  TEXT: FieldMetadataType.TEXT,
  BOOLEAN: FieldMetadataType.BOOLEAN,
};

const getRelationValueIssue = ({
  operand,
  value,
  isTargetObjectWorkspaceMember,
}: {
  operand: ViewFilterOperand;
  value: string;
  isTargetObjectWorkspaceMember: boolean | undefined;
}): PageLayoutFilterValueIssue | undefined => {
  if (!isRecordFilterOperandExpectingValue(operand)) {
    return value === '' ? undefined : { code: 'VALUE_ON_EMPTINESS_OPERAND' };
  }

  const relationValue = jsonRelationFilterValueSchema.safeParse(value).data;

  if (relationValue?.isCurrentRecordSelected === true) {
    return { code: 'CURRENT_RECORD_SELECTED' };
  }

  // View filters allow workflow {{variables}} here; a dashboard has no workflow to resolve them.
  const selectedRecordIds =
    relationValue?.selectedRecordIds ??
    arrayOfUuidOrVariableSchema.parse(value);

  if (!selectedRecordIds.every(isValidUuid)) {
    return { code: 'NOT_RECORD_IDS' };
  }

  if (
    relationValue?.isCurrentWorkspaceMemberSelected === true &&
    isTargetObjectWorkspaceMember === false
  ) {
    return { code: 'CURRENT_WORKSPACE_MEMBER_ON_OTHER_OBJECT' };
  }

  return undefined;
};

// Shape only: select options are checked where the source field is known.
export const getPageLayoutFilterValueIssue = ({
  type,
  filterValue: { operand, value },
  isTargetObjectWorkspaceMember,
}: {
  type: PageLayoutFilterType;
  filterValue: { operand: ViewFilterOperand; value: string };
  isTargetObjectWorkspaceMember?: boolean;
}): PageLayoutFilterValueIssue | undefined => {
  const supportedOperands = getPageLayoutFilterOperands(type);

  if (!supportedOperands.includes(operand)) {
    return { code: 'UNSUPPORTED_OPERAND', supportedOperands };
  }

  const isInstantBoundary =
    type === 'DATE' &&
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(value).success;

  const filterValueValidationIssue = getFilterValueValidationIssue({
    fieldType: isInstantBoundary
      ? FieldMetadataType.DATE_TIME
      : FIELD_TYPE_BY_PAGE_LAYOUT_FILTER_TYPE[type],
    operand,
    value,
  });

  if (isDefined(filterValueValidationIssue)) {
    return { code: 'INVALID_VALUE', filterValueValidationIssue };
  }

  return type === 'RELATION'
    ? getRelationValueIssue({ operand, value, isTargetObjectWorkspaceMember })
    : undefined;
};
