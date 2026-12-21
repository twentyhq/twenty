import { INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS } from '@/inbox/constants/InboxThreadCoreRecordReferenceFields';
import { isRecordListRowFieldDisplayedAsText } from '@/object-record/record-list/utils/isRecordListRowFieldDisplayedAsText';
import { FieldMetadataType } from '~/generated-metadata/graphql';

describe('isRecordListRowFieldDisplayedAsText', () => {
  it('lets the last message use the remaining width when it includes a sender', () => {
    expect(
      isRecordListRowFieldDisplayedAsText({
        fieldDefinition: {
          type: FieldMetadataType.TEXT,
          metadata: {
            objectMetadataNameSingular: 'inboxThread',
            fieldName: 'lastMessageText',
          },
        },
        coreRecordReferenceFields: INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS,
      }),
    ).toBe(true);
  });

  it('distinguishes a sender chip from an ordinary UUID field', () => {
    const fieldDefinition = {
      type: FieldMetadataType.UUID,
      metadata: {
        objectMetadataNameSingular: 'inboxThread',
        fieldName: 'lastMessageSenderWorkspaceMemberId',
      },
    };

    expect(
      isRecordListRowFieldDisplayedAsText({
        fieldDefinition,
        coreRecordReferenceFields: [
          {
            objectNameSingular: 'inboxThread',
            fieldName: 'lastMessageSenderWorkspaceMemberId',
            coreRecordIdFieldName: 'lastMessageSenderWorkspaceMemberId',
            CoreRecordDisplay: () => null,
          },
        ],
      }),
    ).toBe(false);
    expect(
      isRecordListRowFieldDisplayedAsText({
        fieldDefinition,
        coreRecordReferenceFields: [],
      }),
    ).toBe(true);
  });
});
