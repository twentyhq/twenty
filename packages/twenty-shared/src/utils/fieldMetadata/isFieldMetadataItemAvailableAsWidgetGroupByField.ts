import { FieldMetadataType } from '@/types';
import { isFormulaFieldMetadata } from '@/utils/formula/isFormulaFieldMetadata';

export const isFieldMetadataItemAvailableAsWidgetGroupByField = (
  field: { type: FieldMetadataType; isActive?: boolean | null } & Parameters<
    typeof isFormulaFieldMetadata
  >[0],
) =>
  field.isActive === true &&
  field.type === FieldMetadataType.SELECT &&
  !isFormulaFieldMetadata(field);
