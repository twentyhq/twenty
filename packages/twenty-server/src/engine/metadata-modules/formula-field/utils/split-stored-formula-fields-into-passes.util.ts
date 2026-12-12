import { type CompiledFormulaField } from 'src/engine/metadata-modules/formula-field/types/compiled-formula-field.type';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';

// A stored formula reading another one of the same record waits for a later pass, once that one is written
export const splitStoredFormulaFieldsIntoPasses = (
  storedFormulaFields: CompiledFormulaField[],
): CompiledFormulaField[][] => {
  const passes: CompiledFormulaField[][] = [];
  let remainingFormulaFields = storedFormulaFields;

  while (remainingFormulaFields.length > 0) {
    const remainingFieldMetadataIds = new Set(
      remainingFormulaFields.map(
        ({ flatFieldMetadata }) => flatFieldMetadata.id,
      ),
    );
    const readyFormulaFields = remainingFormulaFields.filter(
      ({ dependencies }) =>
        !dependencies.some(
          ({ alias, fieldMetadataId }) =>
            alias === COMPUTED_COLUMN_RECORD_ALIAS &&
            remainingFieldMetadataIds.has(fieldMetadataId),
        ),
    );
    // Formulas cannot read each other in a cycle; this only guards against looping forever
    const pass =
      readyFormulaFields.length > 0
        ? readyFormulaFields
        : remainingFormulaFields;

    passes.push(pass);
    remainingFormulaFields = remainingFormulaFields.filter(
      (formulaField) => !pass.includes(formulaField),
    );
  }

  return passes;
};
