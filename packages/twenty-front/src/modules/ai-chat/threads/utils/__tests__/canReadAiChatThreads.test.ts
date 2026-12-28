import { canReadAiChatThreads } from '@/ai-chat/threads/utils/canReadAiChatThreads';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { mockedUserData } from '~/testing/mock-data/users';

const READABLE = {
  hasAiChatAccess: true,
  readableFields: getMockObjectMetadataItemOrThrow('person').readableFields,
  objectRecordsPermissions:
    mockedUserData.currentUserWorkspace.objectRecordsPermissions[0],
};

describe('canReadAiChatThreads', () => {
  it('allows a member with chat access, readable fields and read permission', () => {
    expect(canReadAiChatThreads(READABLE)).toBe(true);
  });

  it('refuses a member without chat access', () => {
    expect(canReadAiChatThreads({ ...READABLE, hasAiChatAccess: false })).toBe(
      false,
    );
  });

  it('refuses when no thread field is readable', () => {
    expect(canReadAiChatThreads({ ...READABLE, readableFields: [] })).toBe(
      false,
    );
  });

  it('refuses when the member cannot read thread records', () => {
    expect(
      canReadAiChatThreads({
        ...READABLE,
        objectRecordsPermissions: {
          ...READABLE.objectRecordsPermissions,
          canReadAllRecords: false,
          canReadSomeRecords: false,
        },
      }),
    ).toBe(false);
  });
});
