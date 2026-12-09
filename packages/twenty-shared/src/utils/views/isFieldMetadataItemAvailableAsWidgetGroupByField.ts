import { type FieldMetadataFormula } from '@/types/FieldMetadataFormula';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { isFormulaFieldMetadata } from '@/utils/formula/isFormulaFieldMetadata';

// Widgets generate their groups from select options and have no add-group flow.
export const isFieldMetadataItemAvailableAsWidgetGroupByField = (field: {
  type: FieldMetadataType;
  isActive?: boolean | null;
  formula?: Partial<Pick<FieldMetadataFormula, 'expression' | 'tree'>> | null;
}): boolean =>
  field.isActive === true &&
  field.type === FieldMetadataType.SELECT &&
  !isFormulaFieldMetadata(field);
