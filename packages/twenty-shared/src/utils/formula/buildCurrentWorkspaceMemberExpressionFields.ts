import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME } from '@/constants/ExpressionCurrentWorkspaceMemberFieldName';
import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER } from '@/constants/ExpressionCurrentWorkspaceMemberFieldUniversalIdentifier';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from '@/metadata/constants/standard-object-universal-identifiers.constant';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';

const OBJECT_CACHED_WITHOUT_READER_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workspaceMember;

export const buildCurrentWorkspaceMemberExpressionFields = ({
  objectUniversalIdentifier,
  workspaceMemberFields,
}: {
  objectUniversalIdentifier: string;
  workspaceMemberFields: ExpressionFieldDescriptor[];
}): ExpressionFieldDescriptor[] => {
  if (
    objectUniversalIdentifier ===
    OBJECT_CACHED_WITHOUT_READER_UNIVERSAL_IDENTIFIER
  ) {
    return [];
  }

  return [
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
