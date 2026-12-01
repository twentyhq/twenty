import { msg, t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getIncompatibleViewFilterOperandError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-incompatible-view-filter-operand-error.util';
import { getInvalidViewFilterValueError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-invalid-view-filter-value-error.util';

export const validatePageLayoutFilterDefaultValue = ({
  defaultValue,
  fieldMetadataType,
}: {
  defaultValue: PageLayoutFilterDefaultValue | null;
  fieldMetadataType: FieldMetadataType;
}): FlatEntityValidationError[] => {
  if (!isDefined(defaultValue)) {
    return [];
  }

  if (!isString(defaultValue.value)) {
    return [
      {
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter default value must be a string`,
        userFriendlyMessage: msg`Filter default value must be a string`,
        value: defaultValue.value,
      },
    ];
  }

  const incompatibleOperandError = getIncompatibleViewFilterOperandError({
    operand: defaultValue.operand,
    fieldType: fieldMetadataType,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
  });

  if (isDefined(incompatibleOperandError)) {
    return [incompatibleOperandError];
  }

  const invalidValueError = getInvalidViewFilterValueError({
    operand: defaultValue.operand,
    fieldType: fieldMetadataType,
    subFieldName: undefined,
    relationTargetFieldType: undefined,
    value: defaultValue.value,
  });

  return [invalidValueError].filter(isDefined);
};
