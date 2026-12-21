import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import {
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageChannelType,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { CONNECTED_ACCOUNT_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/connected-account-data-seeds.constant';
import { PERSON_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/person-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

describe('participant rematching on workspace member changes', () => {
  const workspaceMemberId = randomUUID();
  const firstEmail = `first-${randomUUID()}@example.com`;
  const nextEmail = `next-${randomUUID()}@example.com`;
  const otherEmail = `other-${randomUUID()}@example.com`;
  const messageThreadId = randomUUID();
  const messageId = randomUUID();
  const earlierMessageIds = Array.from({ length: QUERY_MAX_RECORDS }, () =>
    randomUUID(),
  );
  const appMessageId = randomUUID();
  const appChannelId = randomUUID();
  const calendarEventId = randomUUID();
  let manager: WorkspaceOrmManager;

  const inWorkspace = (work: () => Promise<void>) =>
    manager.executeInWorkspaceContext(
      work,
      buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
    );

  const repository = (objectName: string) =>
    manager.getRepositoryWithoutPermissionChecks(objectName);

  beforeEach(async () => {
    manager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );

    await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).insert({
      id: appChannelId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.TIM,
      handle: appChannelId,
      type: MessageChannelType.APP,
      visibility: MessageChannelVisibility.METADATA,
      pendingGroupEmailsAction: MessageChannelPendingGroupEmailsAction.NONE,
      syncStage: MessageChannelSyncStage.PENDING_CONFIGURATION,
      isSyncEnabled: false,
    });

    await inWorkspace(async () => {
      await repository('messageThread').insert({ id: messageThreadId });
      await repository('message').insert(
        [messageId, appMessageId, ...earlierMessageIds].map((id) => ({
          id,
          messageThreadId,
          subject: 'Member rematch',
          receivedAt: '2026-01-01T12:00:00.000Z',
        })),
      );
      await repository('messageChannelMessageAssociation').insert({
        messageId: appMessageId,
        messageChannelId: appChannelId,
      });
      await repository('calendarEvent').insert({
        id: calendarEventId,
        title: 'Member rematch',
        startsAt: '2026-01-01T12:00:00.000Z',
        endsAt: '2026-01-01T13:00:00.000Z',
      });

      const participants = [
        {
          handle: firstEmail.toUpperCase(),
          personId: PERSON_DATA_SEED_IDS.ID_1,
        },
        { handle: nextEmail },
        { handle: otherEmail },
      ];

      await repository('messageParticipant').insert([
        ...earlierMessageIds.map((id) => ({
          messageId: id,
          handle: firstEmail,
          role: 'FROM',
        })),
        ...participants.map((participant) => ({
          messageId,
          ...participant,
          role: 'TO',
        })),
        {
          messageId: appMessageId,
          handle: firstEmail,
          role: 'FROM',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
        },
      ]);
      await repository('calendarEventParticipant').insert(
        participants.map((participant) => ({
          calendarEventId,
          ...participant,
        })),
      );
    });
  });

  afterEach(async () => {
    await inWorkspace(async () => {
      await repository('messageChannelMessageAssociation').delete({
        messageChannelId: appChannelId,
      });
      await repository('message').delete({ messageThreadId });
      await repository('messageThread').delete(messageThreadId);
      await repository('calendarEvent').delete(calendarEventId);
      await repository('workspaceMember').delete(workspaceMemberId);
    });
    await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).delete(
      appChannelId,
    );
    await waitForAllJobsToFinish();
  });

  const expectLinks = async (currentEmail: string | null) => {
    await waitForAllJobsToFinish();
    await inWorkspace(async () => {
      for (const [objectName, where] of [
        ['messageParticipant', { messageId }],
        ['calendarEventParticipant', { calendarEventId }],
      ] as const) {
        const participants = await repository(objectName).find({ where });

        expect(participants).toContainEqual(
          expect.objectContaining({
            handle: firstEmail.toUpperCase(),
            personId: PERSON_DATA_SEED_IDS.ID_1,
          }),
        );
        expect(
          Object.fromEntries(
            participants.map(({ handle, workspaceMemberId }) => [
              handle,
              workspaceMemberId,
            ]),
          ),
        ).toEqual({
          [firstEmail.toUpperCase()]:
            currentEmail === firstEmail ? workspaceMemberId : null,
          [nextEmail]: currentEmail === nextEmail ? workspaceMemberId : null,
          [otherEmail]: null,
        });
      }

      const appParticipant = await repository(
        'messageParticipant',
      ).findOneByOrFail({ messageId: appMessageId });

      expect(appParticipant.workspaceMemberId).toBe(
        WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      );

      expect(
        await repository('messageParticipant').count({
          where: { workspaceMemberId, handle: firstEmail },
        }),
      ).toBe(currentEmail === firstEmail ? earlierMessageIds.length : 0);
    });
  };

  it('links existing messages and events on join and moves the links when the login email changes', async () => {
    await inWorkspace(async () => {
      await repository('workspaceMember').insert({
        id: workspaceMemberId,
        userId: randomUUID(),
        userEmail: firstEmail,
      });
    });
    await expectLinks(firstEmail);

    await inWorkspace(async () => {
      await repository('workspaceMember').update(workspaceMemberId, {
        userEmail: nextEmail.toUpperCase(),
      });
    });
    await expectLinks(nextEmail);

    await inWorkspace(async () => {
      await repository('workspaceMember').update(workspaceMemberId, {
        userEmail: null,
      });
    });
    await expectLinks(null);
  });
});
