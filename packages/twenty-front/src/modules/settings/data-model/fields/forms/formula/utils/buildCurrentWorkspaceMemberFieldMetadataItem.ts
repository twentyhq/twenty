import { t } from '@lingui/core/macro';
import {
  EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME,
  EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';
import { FieldMetadataType } from 'twenty-shared/types';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RelationType } from '~/generated-metadata/graphql';

type CurrentWorkspaceMemberRelationObject = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'nameSingular' | 'namePlural'
>;

// No field holds the reader, so the editor lists it as a relation of the object to its workspace member
export const buildCurrentWorkspaceMemberFieldMetadataItem = ({
  objectMetadataItem,
  workspaceMemberObjectMetadataItem,
}: {
  objectMetadataItem: CurrentWorkspaceMemberRelationObject;
  workspaceMemberObjectMetadataItem: CurrentWorkspaceMemberRelationObject &
    Pick<EnrichedObjectMetadataItem, 'createdAt' | 'updatedAt'>;
}): FieldMetadataItem => {
  const fieldMetadata = {
    id: EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
    name: EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_NAME,
  };

  return {
    ...fieldMetadata,
    universalIdentifier:
      EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
    label: t`Current workspace member`,
    type: FieldMetadataType.RELATION,
    isActive: true,
    createdAt: workspaceMemberObjectMetadataItem.createdAt,
    updatedAt: workspaceMemberObjectMetadataItem.updatedAt,
    relation: {
      type: RelationType.MANY_TO_ONE,
      sourceFieldMetadata: fieldMetadata,
      targetFieldMetadata: fieldMetadata,
      sourceObjectMetadata: objectMetadataItem,
      targetObjectMetadata: workspaceMemberObjectMetadataItem,
    },
  };
};
