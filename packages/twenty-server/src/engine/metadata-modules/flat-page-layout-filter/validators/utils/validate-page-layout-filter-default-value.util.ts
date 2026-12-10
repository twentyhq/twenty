import { msg, t } from '@lingui/core/macro';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { instantFilterValueSchema, isDefined } from 'twenty-shared/utils';

import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getInvalidViewFilterValueError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error.util';

export const validatePageLayoutFilterDefaultValue = (
  defaultValue: PageLayoutFilterDefaultValue | null | undefined,
): FlatEntityValidationError[] => {
  if (!isDefined(defaultValue)) {
    return [];
  }

  if (defaultValue.operand === ViewFilterOperand.IS_RELATIVE) {
    return [
      {
        message: t`Relative dates are not supported on page layout filters.`,
        userFriendlyMessage: msg`Relative dates are not supported on dashboard filters`,
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
      },
    ];
  }

  const isInstantBoundary =
    (defaultValue.operand === ViewFilterOperand.IS_AFTER ||
      defaultValue.operand === ViewFilterOperand.IS_BEFORE) &&
    instantFilterValueSchema.safeParse(defaultValue.value).success;
  const filter = {
    fieldType: isInstantBoundary
      ? FieldMetadataType.DATE_TIME
      : FieldMetadataType.DATE,
    operand: defaultValue.operand,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
  };

  const error =
    getIncompatibleViewFilterOperandError(filter) ??
    getInvalidViewFilterValueError({ ...filter, value: defaultValue.value });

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
