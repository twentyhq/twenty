import { isRecordListRowFieldDisplayedAsText } from '@/object-record/record-list/utils/isRecordListRowFieldDisplayedAsText';
import { FieldMetadataType } from '~/generated-metadata/graphql';

describe('isRecordListRowFieldDisplayedAsText', () => {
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
