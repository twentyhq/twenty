import { msg, t } from '@lingui/core/macro';
import {
  type FieldMetadataType,
  type ViewFilterOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getUnsupportedFilterOperand } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-unsupported-filter-operand.util';
import { ViewFilterExceptionCode } from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';

export const getIncompatibleViewFilterOperandError = ({
  operand,
  fieldType,
  subFieldName,
  relationTargetFieldType,
}: {
  operand: ViewFilterOperand;
  fieldType: FieldMetadataType;
  subFieldName: string | null | undefined;
  relationTargetFieldType: FieldMetadataType | undefined;
}) => {
  const unsupportedOperand = getUnsupportedFilterOperand({
    operand,
    fieldType,
    subFieldName,
    relationTargetFieldType,
  });

  if (!isDefined(unsupportedOperand)) {
    return undefined;
  }

  const { filterType, allowedOperands } = unsupportedOperand;

  return {
    code: ViewFilterExceptionCode.INVALID_VIEW_FILTER_DATA,
    message: t`Operand "${operand}" is not supported on field type "${filterType}". Supported operands: ${allowedOperands.join(', ')}.`,
    userFriendlyMessage: msg`Filter operand is not supported for this field type`,
  };
};
