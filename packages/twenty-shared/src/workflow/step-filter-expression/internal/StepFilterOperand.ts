import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type FieldMetadataType } from '@/types/FieldMetadataType';

export type StepFilterOperand = {
  node: ExpressionNode;
  // Known when the node reads a field the way a condition reads it, with a null boolean read as false
  fieldType?: FieldMetadataType;
  // What tells a null from a false when the node above cannot
  definednessNode?: ExpressionNode;
};
