import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';
import { isRecordListRowFieldValueEmpty } from '@/object-record/record-list/utils/isRecordListRowFieldValueEmpty';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const SENDER_FIELD_DEFINITION = {
  type: FieldMetadataType.UUID,
  metadata: {
    fieldName: 'senderId',
    objectMetadataNameSingular: 'thread',
  },
};

const SENDER_CORE_RECORD_REFERENCE_FIELD: CoreRecordReferenceField = {
  objectNameSingular: 'thread',
  fieldName: 'senderId',
  coreRecordIdFieldName: 'senderId',
  CoreRecordDisplay: () => null,
};

const THREAD_WITHOUT_SENDER = {
  __typename: 'Thread',
  id: 'thread-id',
  senderId: null,
};

describe('isRecordListRowFieldValueEmpty', () => {
  it.each([
    { senderId: null, message: 'Hello', isEmpty: false },
    { senderId: 'member', message: null, isEmpty: true },
  ])(
    'uses the text itself to determine whether a preview is empty ($message)',
    ({ senderId, message, isEmpty }) => {
      expect(
        isRecordListRowFieldValueEmpty({
          fieldDefinition: {
            type: FieldMetadataType.TEXT,
            metadata: {
              fieldName: 'message',
              objectMetadataNameSingular: 'thread',
            },
          },
          record: { ...THREAD_WITHOUT_SENDER, senderId, message },
          coreRecordReferenceFields: [
            {
              objectNameSingular: 'thread',
              fieldName: 'message',
              coreRecordIdFieldName: 'senderId',
              displayType: 'text',
              CoreRecordDisplay: () => null,
            },
          ],
        }),
      ).toBe(isEmpty);
    },
  );

  it('treats a core record reference without a core record id as empty', () => {
    expect(
      isRecordListRowFieldValueEmpty({
        fieldDefinition: SENDER_FIELD_DEFINITION,
        record: THREAD_WITHOUT_SENDER,
        coreRecordReferenceFields: [SENDER_CORE_RECORD_REFERENCE_FIELD],
      }),
    ).toBe(true);
  });

  it('keeps a core record reference that has an empty display', () => {
    expect(
      isRecordListRowFieldValueEmpty({
        fieldDefinition: SENDER_FIELD_DEFINITION,
        record: THREAD_WITHOUT_SENDER,
        coreRecordReferenceFields: [
          {
            ...SENDER_CORE_RECORD_REFERENCE_FIELD,
            EmptyCoreRecordDisplay: () => null,
          },
        ],
      }),
    ).toBe(false);
  });
});
