import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';

const LAST_MESSAGE_SENDER_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.inboxThread.fields.lastMessageSenderWorkspaceMemberId
    .universalIdentifier;

export const buildInboxThreadLastMessageSenderViewFieldsToHide = ({
  flatViewFields,
  now,
}: {
  flatViewFields: FlatViewField[];
  now: string;
}): FlatViewField[] =>
  flatViewFields
    .filter(
      (flatViewField) =>
        flatViewField.fieldMetadataUniversalIdentifier ===
          LAST_MESSAGE_SENDER_FIELD_UNIVERSAL_IDENTIFIER &&
        flatViewField.isVisible,
    )
    .map((flatViewField) => ({
      ...flatViewField,
      isVisible: false,
      updatedAt: now,
    }));
