import { getRecordListInboxThreadFieldMetadataIds } from '@/object-record/record-list/utils/getRecordListInboxThreadFieldMetadataIds';
import { StandardObjectNameSingular } from 'twenty-shared/types';

const fields = [
  { id: 'title-id', name: 'title' },
  { id: 'workspace-member-id', name: 'workspaceMember' },
  { id: 'writer-workspace-member-ids-id', name: 'writerWorkspaceMemberIds' },
  { id: 'channel-snoozed-until-id', name: 'channelSnoozedUntil' },
];

describe('getRecordListInboxThreadFieldMetadataIds', () => {
  it('should return the member and channel status fields of an inbox thread', () => {
    expect(
      getRecordListInboxThreadFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.AgentChatThread,
        fields,
      }),
    ).toEqual([
      'workspace-member-id',
      'writer-workspace-member-ids-id',
      'channel-snoozed-until-id',
    ]);
  });

  it('should return nothing for another object', () => {
    expect(
      getRecordListInboxThreadFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.Company,
        fields,
      }),
    ).toEqual([]);
  });
});
