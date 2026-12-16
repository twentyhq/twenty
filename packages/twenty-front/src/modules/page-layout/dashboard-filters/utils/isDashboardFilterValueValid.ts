import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  type PageLayoutFilterType,
  ViewFilterOperand,
} from 'twenty-shared/types';
import {
  getFilterValueValidationIssue,
  getPageLayoutFilterOperands,
  instantFilterValueSchema,
  isDefined,
} from 'twenty-shared/utils';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const isDashboardFilterValueValid = ({
  type,
  value: { operand, value },
}: {
  type: PageLayoutFilterType;
  value: PageLayoutFilterDefaultValue;
}) => {
  if (!getPageLayoutFilterOperands(type).includes(operand)) {
    return false;
  }

  const isInstantBoundary =
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(value).success;

  return !isDefined(
    getFilterValueValidationIssue({
      fieldType: isInstantBoundary
        ? FieldMetadataType.DATE_TIME
        : PAGE_LAYOUT_FILTER_FIELD_TYPES[type][0],
      operand,
      value,
    }),
  );
};
