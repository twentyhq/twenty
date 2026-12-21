import { getInboxThreadAvatarFieldMetadataIds } from '@/object-record/utils/getInboxThreadAvatarFieldMetadataIds';
import { StandardObjectNameSingular } from 'twenty-shared/types';

const fields = [
  { id: 'title-id', name: 'title' },
  { id: 'workspace-member-id', name: 'workspaceMember' },
  { id: 'writer-workspace-member-ids-id', name: 'writerWorkspaceMemberIds' },
  { id: 'icon-id', name: 'icon' },
  { id: 'color-id', name: 'color' },
  { id: 'avatar-file-id', name: 'avatarFile' },
];

describe('getInboxThreadAvatarFieldMetadataIds', () => {
  it('should return the fields an inbox thread avatar is drawn from', () => {
    expect(
      getInboxThreadAvatarFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.InboxThread,
        fields,
      }),
    ).toEqual([
      'workspace-member-id',
      'writer-workspace-member-ids-id',
      'icon-id',
      'color-id',
      'avatar-file-id',
    ]);
  });

  it('should return nothing for another object', () => {
    expect(
      getInboxThreadAvatarFieldMetadataIds({
        nameSingular: StandardObjectNameSingular.Company,
        fields,
      }),
    ).toEqual([]);
  });
});
