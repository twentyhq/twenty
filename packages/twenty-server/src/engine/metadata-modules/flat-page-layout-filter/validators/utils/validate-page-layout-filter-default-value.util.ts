import { msg, t } from '@lingui/core/macro';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { instantFilterValueSchema, isDefined } from 'twenty-shared/utils';

import { type PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getInvalidViewFilterValueError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error.util';

const SELECT_PAGE_LAYOUT_FILTER_OPERANDS: ViewFilterOperand[] = [
  ViewFilterOperand.IS,
  ViewFilterOperand.IS_NOT,
];

const getDateDefaultValueError = ({
  operand,
  value,
}: PageLayoutFilterDefaultValue) => {
  if (operand === ViewFilterOperand.IS_RELATIVE) {
    return {
      message: t`Relative dates are not supported on page layout filters.`,
      userFriendlyMessage: msg`Relative dates are not supported on dashboard filters`,
    };
  }

  const isInstantBoundary =
    (operand === ViewFilterOperand.IS_AFTER ||
      operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(value).success;
  const filter = {
    fieldType: isInstantBoundary
      ? FieldMetadataType.DATE_TIME
      : FieldMetadataType.DATE,
    operand,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
  };

  return (
    getIncompatibleViewFilterOperandError(filter) ??
    getInvalidViewFilterValueError({ ...filter, value })
  );
};

const getSelectDefaultValueError = ({
  operand,
  value,
}: PageLayoutFilterDefaultValue) => {
  if (!SELECT_PAGE_LAYOUT_FILTER_OPERANDS.includes(operand)) {
    return {
      message: t`Operand "${operand}" is not supported on select page layout filters. Supported operands: IS, IS_NOT.`,
      userFriendlyMessage: msg`Filter operand is not supported for this field type`,
    };
  }

  return getInvalidViewFilterValueError({
    fieldType: FieldMetadataType.SELECT,
    operand,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
    value,
  });
};

const GET_DEFAULT_VALUE_ERROR_BY_FILTER_TYPE: Record<
  PageLayoutFilterType,
  (
    defaultValue: PageLayoutFilterDefaultValue,
  ) => Omit<FlatEntityValidationError, 'code'> | undefined
> = {
  DATE: getDateDefaultValueError,
  SELECT: getSelectDefaultValueError,
};

// Checks the shape only: options are checked against the source field by the filter validator.
export const validatePageLayoutFilterDefaultValue = ({
  type,
  defaultValue,
}: {
  type: PageLayoutFilterType;
  defaultValue: PageLayoutFilterDefaultValue | null | undefined;
}): FlatEntityValidationError[] => {
  if (!isDefined(defaultValue)) {
    return [];
  }

  const error = GET_DEFAULT_VALUE_ERROR_BY_FILTER_TYPE[type](defaultValue);

  if (!isDefined(error)) {
    return [];
  }

  return [
    {
      ...error,
      code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    },
  ];
};
