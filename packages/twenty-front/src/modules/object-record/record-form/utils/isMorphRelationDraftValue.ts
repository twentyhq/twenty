import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

type MorphRelationDraftValue = {
  targetObjectMetadataId: string;
  id: string;
};

export const isMorphRelationDraftValue = (
  draftValue: unknown,
): draftValue is MorphRelationDraftValue =>
  isDefined(draftValue) &&
  typeof draftValue === 'object' &&
  'targetObjectMetadataId' in draftValue &&
  isNonEmptyString(draftValue.targetObjectMetadataId) &&
  'id' in draftValue &&
  isNonEmptyString(draftValue.id);
