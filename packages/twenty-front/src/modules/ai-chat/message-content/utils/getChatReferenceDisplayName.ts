import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { assertUnreachable } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const getChatReferenceDisplayName = ({
  reference,
  objectMetadataItem,
  viewName,
}: {
  reference: ChatReferenceIdentity;
  objectMetadataItem: EnrichedObjectMetadataItem | undefined;
  viewName: string | undefined;
}): string | undefined => {
  switch (reference.kind) {
    case 'records':
    case 'object':
      return objectMetadataItem?.labelPlural;
    case 'field':
      return objectMetadataItem?.fields.find(
        (field) => field.name === reference.fieldName,
      )?.label;
    case 'view':
      return viewName;
    case 'record':
    case 'role':
    case 'app':
    case 'skill':
    case 'tool':
      return undefined;
    default:
      return assertUnreachable(reference);
  }
};
