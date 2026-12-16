import { type FieldMetadataFormulaEvaluation } from './FieldMetadataFormulaEvaluation';
import { type FieldMetadataType } from './FieldMetadataType';
import { type RelationType } from './RelationType';

export type ExpressionFieldDescriptor = {
  name: string;
  type: FieldMetadataType;
  universalIdentifier: string;
  relationType?: RelationType;
  formulaEvaluation?: FieldMetadataFormulaEvaluation;
  relationTargetFields?: ExpressionFieldDescriptor[];
};
