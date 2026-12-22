import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME } from '@/constants/ExpressionCurrentWorkspaceMemberFieldName';
import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER } from '@/constants/ExpressionCurrentWorkspaceMemberFieldUniversalIdentifier';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { isDefined } from '@/utils/validation/isDefined';

// The reader is read like a relation to a workspace member, and a field of the object with the same name hides it
export const addCurrentWorkspaceMemberExpressionField = ({
  fields,
  workspaceMemberFields,
}: {
  fields: ExpressionFieldDescriptor[];
  workspaceMemberFields: ExpressionFieldDescriptor[] | undefined;
}): ExpressionFieldDescriptor[] => {
  const isHiddenByField = fields.some(
    ({ name }) => name === EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME,
  );

  if (!isDefined(workspaceMemberFields) || isHiddenByField) {
    return fields;
  }

  return [
    ...fields,
    {
      name: EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME,
      type: FieldMetadataType.RELATION,
      universalIdentifier:
        EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
      relationType: RelationType.MANY_TO_ONE,
      formulaEvaluation: 'QUERY_TIME',
      relationTargetFields: workspaceMemberFields,
    },
  ];
};
