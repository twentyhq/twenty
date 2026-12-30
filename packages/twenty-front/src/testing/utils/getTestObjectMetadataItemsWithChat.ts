import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { TEST_CHAT_OBJECT_METADATA_ID } from '~/testing/constants/TestChatObjectMetadataId';

const CHAT_OBJECT_DEFINITIONS = [
  {
    id: TEST_CHAT_OBJECT_METADATA_ID,
    nameSingular: StandardObjectNameSingular.InboxThread,
    namePlural: 'inboxThreads',
    labelSingular: 'Inbox thread',
    labelPlural: 'Inbox threads',
    labelFieldName: 'title',
    hasAvatarField: true,
    fieldNames: ['id', 'title', 'createdAt', 'updatedAt', 'deletedAt'],
  },
  {
    id: '20202020-0000-4000-8000-0000000000dd',
    nameSingular: StandardObjectNameSingular.InboxThreadTarget,
    namePlural: 'inboxThreadTargets',
    labelSingular: 'Inbox thread target',
    labelPlural: 'Inbox thread targets',
    labelFieldName: 'id',
    hasAvatarField: false,
    fieldNames: ['id'],
  },
];

export const getTestObjectMetadataItemsWithChat = (
  objectMetadataItems: EnrichedObjectMetadataItem[],
): EnrichedObjectMetadataItem[] => {
  const objectMetadataTemplate = objectMetadataItems.find(
    ({ nameSingular }) => nameSingular === StandardObjectNameSingular.Note,
  );

  assertIsDefinedOrThrow(objectMetadataTemplate);

  const chatObjectMetadataItems = CHAT_OBJECT_DEFINITIONS.filter(
    ({ nameSingular }) =>
      !objectMetadataItems.some(
        (objectMetadataItem) =>
          objectMetadataItem.nameSingular === nameSingular,
      ),
  ).map(
    ({ labelFieldName, hasAvatarField, fieldNames, ...objectDefinition }) => {
      const templateFields = objectMetadataTemplate.fields
        .filter(({ name }) => fieldNames.includes(name))
        .map((field) => {
          const id = v4();

          return {
            ...field,
            id,
            universalIdentifier: id,
            objectMetadataId: objectDefinition.id,
          };
        });
      const labelField = templateFields.find(
        ({ name }) => name === labelFieldName,
      );

      assertIsDefinedOrThrow(labelField);

      const avatarFieldId = v4();
      const avatarField = {
        ...labelField,
        id: avatarFieldId,
        universalIdentifier: avatarFieldId,
        name: 'avatar',
        label: 'Avatar',
        type: FieldMetadataType.AVATAR,
      };
      const fields = hasAvatarField
        ? [...templateFields, avatarField]
        : templateFields;

      return {
        ...objectMetadataTemplate,
        ...objectDefinition,
        universalIdentifier: objectDefinition.id,
        labelIdentifierFieldMetadataId: labelField.id,
        imageIdentifierFieldMetadataId: hasAvatarField ? avatarField.id : null,
        isSystem: true,
        isSearchable: false,
        fields,
        readableFields: fields,
        updatableFields: fields,
        indexMetadatas: [],
        searchFieldMetadatas: [],
      };
    },
  );

  return [...objectMetadataItems, ...chatObjectMetadataItems];
};
