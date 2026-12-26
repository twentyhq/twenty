import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME } from '@/constants/ExpressionCurrentWorkspaceMemberFieldName';
import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER } from '@/constants/ExpressionCurrentWorkspaceMemberFieldUniversalIdentifier';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';

export const buildCurrentWorkspaceMemberExpressionField = ({
  workspaceMemberFields,
}: {
  workspaceMemberFields: ExpressionFieldDescriptor[];
}): ExpressionFieldDescriptor => ({
  name: EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME,
  type: FieldMetadataType.RELATION,
  universalIdentifier:
    EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
  relationType: RelationType.MANY_TO_ONE,
  formulaEvaluation: 'QUERY_TIME',
  relationTargetFields: workspaceMemberFields,
});
