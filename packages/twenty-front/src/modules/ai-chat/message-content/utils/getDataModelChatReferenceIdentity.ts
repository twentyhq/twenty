import { matchPath } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

import { type ChatReferenceObjectMetadataItem } from '@/ai-chat/message-content/types/ChatReferenceObjectMetadataItem';

export const getDataModelChatReferenceIdentity = ({
  pathname,
  objectMetadataItems,
}: {
  pathname: string;
  objectMetadataItems: ChatReferenceObjectMetadataItem[];
}): ChatReferenceIdentity | null => {
  const fieldMatch = matchPath(
    getSettingsPath(SettingsPath.ObjectFieldEdit),
    pathname,
  );
  const objectMatch = matchPath(
    getSettingsPath(SettingsPath.ObjectDetail),
    pathname,
  );
  const objectNamePlural = (fieldMatch ?? objectMatch)?.params.objectNamePlural;
  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.namePlural === objectNamePlural,
  );

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  const field = objectMetadataItem.fields.find(
    (objectField) => objectField.name === fieldMatch?.params.fieldName,
  );

  if (isDefined(field)) {
    return {
      kind: 'field',
      objectNameSingular: objectMetadataItem.nameSingular,
      fieldName: field.name,
    };
  }

  return isDefined(objectMatch)
    ? { kind: 'object', objectNameSingular: objectMetadataItem.nameSingular }
    : null;
};
