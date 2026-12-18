import { isMorphRelationHead } from 'twenty-shared/utils';

import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

type MorphRelationGroupMember = Pick<
  UniversalFlatFieldMetadata,
  | 'type'
  | 'universalIdentifier'
  | 'morphId'
  | 'objectMetadataUniversalIdentifier'
  | 'applicationUniversalIdentifier'
>;

export const isMorphRelationHeadOfTarget = ({
  candidateHead,
  target,
}: {
  candidateHead: MorphRelationGroupMember;
  target: MorphRelationGroupMember;
}): boolean =>
  isMorphRelationHead(candidateHead) &&
  candidateHead.morphId === target.morphId &&
  candidateHead.objectMetadataUniversalIdentifier ===
    target.objectMetadataUniversalIdentifier &&
  candidateHead.applicationUniversalIdentifier ===
    target.applicationUniversalIdentifier;
