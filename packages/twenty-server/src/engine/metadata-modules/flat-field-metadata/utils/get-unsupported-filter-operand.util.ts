import {
  type FieldMetadataType,
  type ViewFilterOperand,
} from 'twenty-shared/types';
import {
  getFilterOperandsForFilterableFieldType,
  getFilterTypeFromFieldType,
} from 'twenty-shared/utils';

import { getEffectiveFilterFieldType } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-effective-filter-field-type.util';

export const getUnsupportedFilterOperand = ({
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
  const filterType = getFilterTypeFromFieldType(
    getEffectiveFilterFieldType({ fieldType, relationTargetFieldType }),
  );

  const allowedOperands = getFilterOperandsForFilterableFieldType({
    filterType,
    subFieldName,
  });

  return allowedOperands.includes(operand)
    ? undefined
    : { filterType, allowedOperands };
};
