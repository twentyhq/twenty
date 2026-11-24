import { type ObjectRecord } from 'twenty-shared/types';
import { type Repository } from 'typeorm';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { MessageChannelMessageAssociationReadCustomPermissionHandlerService } from 'src/engine/permissions/record-read-custom-permissions/handlers/message-channel-message-association/message-channel-message-association-read-custom-permission-handler.service';

describe('MessageChannelMessageAssociationReadCustomPermissionHandlerService', () => {
  const executeInWorkspaceContext = jest.fn();

  const service =
    new MessageChannelMessageAssociationReadCustomPermissionHandlerService(
      { executeInWorkspaceContext } as unknown as WorkspaceOrmManager,
      { find: jest.fn() } as unknown as Repository<MessageChannelEntity>,
    );

  const authContext = {
    type: 'user',
    workspace: { id: 'workspace-1' },
    userWorkspaceId: 'user-workspace-1',
  } as unknown as WorkspaceAuthContext;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('masks the read state of an association selected without its id', async () => {
    const records = [{ isRead: false }] as unknown as ObjectRecord[];

    await service.applyToRecords({ records, authContext });

    expect(records).toEqual([{ isRead: true }]);
    expect(executeInWorkspaceContext).not.toHaveBeenCalled();
  });

  it('leaves associations without a read state untouched', async () => {
    const records = [{ id: 'association-1' }];

    await service.applyToRecords({ records, authContext });

    expect(records).toEqual([{ id: 'association-1' }]);
    expect(executeInWorkspaceContext).not.toHaveBeenCalled();
  });
});
