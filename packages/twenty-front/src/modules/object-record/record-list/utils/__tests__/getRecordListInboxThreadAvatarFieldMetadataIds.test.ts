import { getRecordListInboxThreadAvatarFieldMetadataIds } from '@/object-record/record-list/utils/getRecordListInboxThreadAvatarFieldMetadataIds';
import { StandardObjectNameSingular } from 'twenty-shared/types';

const fields = [
  { id: 'title-id', name: 'title' },
  { id: 'workspace-member-id', name: 'workspaceMember' },
  { id: 'writer-workspace-member-ids-id', name: 'writerWorkspaceMemberIds' },
];

describe('getRecordListInboxThreadAvatarFieldMetadataIds', () => {
  it('should return the fields holding the members of an inbox thread', () => {
    expect(
      getRecordListInboxThreadAvatarFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.AgentChatThread,
        fields,
      }),
    ).toEqual(['workspace-member-id', 'writer-workspace-member-ids-id']);
  });

  it('should return nothing for another object', () => {
    expect(
      getRecordListInboxThreadAvatarFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.Company,
        fields,
      }),
    ).toEqual([]);
  });
});
