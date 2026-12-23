import { Logger } from '@nestjs/common';

import { InboxThreadConversationType } from 'twenty-shared/ai';
import { IsNull } from 'typeorm';

import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';

const GENERATED_AVATAR = {
  iconName: null,
  emoji: '🚀',
  files: null,
  iconColor: 'blue',
  backgroundColor: 'blue',
};

const buildService = () => {
  const threadRepository = {
    findOne: jest.fn().mockResolvedValue({
      id: 'thread-id',
      title: null,
      conversationType: InboxThreadConversationType.STANDARD,
    }),
    update: jest.fn().mockResolvedValue(undefined),
  };
  const emitThreadUpdated = jest.fn().mockResolvedValue(undefined);
  const service = new InboxService(
    threadRepository as never,
    {} as never,
    {} as never,
    {
      generateThreadTitleAndAvatar: jest
        .fn()
        .mockResolvedValue({ title: 'Launch plan', avatar: GENERATED_AVATAR }),
    } as never,
    {} as never,
    { emitThreadUpdated } as never,
    {} as never,
    {} as never,
  );

  return { service, threadRepository, emitThreadUpdated };
};

const GENERATE_TITLE_ARGUMENTS = {
  threadId: 'thread-id',
  messageContent: 'Help me plan the launch',
  workspaceId: 'workspace-id',
  userWorkspaceId: 'user-workspace-id',
};

describe('InboxService generateTitleIfNeeded', () => {
  it('writes the generated avatar only on a thread with no icon, emoji or image', async () => {
    const { service, threadRepository } = buildService();

    await expect(
      service.generateTitleIfNeeded(GENERATE_TITLE_ARGUMENTS),
    ).resolves.toBe('Launch plan');

    expect(threadRepository.update).toHaveBeenLastCalledWith(
      'workspace-id',
      {
        id: 'thread-id',
        avatar: { iconName: IsNull(), emoji: IsNull(), files: IsNull() },
      },
      { avatar: GENERATED_AVATAR },
    );
  });

  it('keeps the title and reports the thread when the avatar cannot be written', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();

    const { service, threadRepository, emitThreadUpdated } = buildService();

    threadRepository.update
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('avatar column missing'));

    await expect(
      service.generateTitleIfNeeded(GENERATE_TITLE_ARGUMENTS),
    ).resolves.toBe('Launch plan');
    expect(emitThreadUpdated).toHaveBeenCalledTimes(1);
  });
});
