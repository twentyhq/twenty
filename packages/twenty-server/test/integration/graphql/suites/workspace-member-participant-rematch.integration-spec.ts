import { randomBytes, randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import {
  ConnectedAccountProvider,
  MessageChannelPendingGroupEmailsAction,
  MessageChannelSyncStage,
  MessageChannelType,
  MessageChannelVisibility,
} from 'twenty-shared/types';

import { type ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';
import { type WorkspaceMemberHandleService } from 'src/modules/match-participant/workspace-member-handle.service';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CALENDAR_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/calendar-channel-seed-ids.constant';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { CONNECTED_ACCOUNT_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/connected-account-data-seeds.constant';
import { PERSON_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/person-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

describe('participant rematching on workspace member changes', () => {
  const workspaceMemberId = randomUUID();
  const firstAccountId = randomUUID();
  const secondAccountId = randomUUID();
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

      const orderedIds = Array.from({ length: QUERY_MAX_RECORDS + 1 }, () =>
        randomUUID(),
      ).sort();
      const participants = [
        {
          handle: firstEmail.toUpperCase(),
          personId: PERSON_DATA_SEED_IDS.ID_1,
        },
        { handle: nextEmail },
        { handle: otherEmail },
      ];

      await repository('messageParticipant').insert([
        ...earlierMessageIds.map((id, index) => ({
          id: orderedIds[index],
          messageId: id,
          handle: firstEmail,
          role: 'FROM',
        })),
        ...participants.map((participant, index) => ({
          id: index === 0 ? orderedIds[QUERY_MAX_RECORDS] : randomUUID(),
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
    await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).delete([firstAccountId, secondAccountId]);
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

  const expectLinks = async ({
    currentEmail,
    expectedMemberId = workspaceMemberId,
  }: {
    currentEmail: string | null;
    expectedMemberId?: string;
  }) => {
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
            currentEmail === firstEmail ? expectedMemberId : null,
          [nextEmail]: currentEmail === nextEmail ? expectedMemberId : null,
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
          where: { workspaceMemberId: expectedMemberId, handle: firstEmail },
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
    await expectLinks({ currentEmail: firstEmail });

    await inWorkspace(async () => {
      await repository('workspaceMember').update(workspaceMemberId, {
        userEmail: nextEmail.toUpperCase(),
      });
    });
    await expectLinks({ currentEmail: nextEmail });

    await inWorkspace(async () => {
      await repository('workspaceMember').update(workspaceMemberId, {
        userEmail: null,
      });
    });
    await expectLinks({ currentEmail: null });
  });

  it('continues past a full batch of app-channel participants', async () => {
    await inWorkspace(async () => {
      await repository('messageChannelMessageAssociation').insert(
        earlierMessageIds.map((id) => ({
          messageId: id,
          messageChannelId: appChannelId,
          messageExternalId: id,
        })),
      );
      await repository('workspaceMember').insert({
        id: workspaceMemberId,
        userId: randomUUID(),
        userEmail: firstEmail,
      });
    });
    await waitForAllJobsToFinish();

    await inWorkspace(async () => {
      const linked = await repository('messageParticipant').find({
        where: { workspaceMemberId },
      });

      expect(linked).toEqual([expect.objectContaining({ messageId })]);
    });
  });

  it('rematches oversized imported handles without truncating them', async () => {
    const handle = randomBytes(3072).toString('hex');
    const id = randomUUID();

    await inWorkspace(async () => {
      await repository('messageParticipant').insert({
        id,
        messageId,
        handle,
        role: 'TO',
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      });
    });

    await getAppProviderByClassName<
      MatchParticipantService<MessageParticipantWorkspaceEntity>
    >('MatchParticipantService').matchParticipantsForWorkspaceMembers({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataName: 'messageParticipant',
      participantMatching: {
        workspaceMemberIds: [],
        workspaceMemberEmails: [handle.toUpperCase()],
      },
    });

    await inWorkspace(async () => {
      expect(
        await repository('messageParticipant').findOneByOrFail({ id }),
      ).toMatchObject({ handle, workspaceMemberId: null });
    });
  });

  it.each([
    { provider: ConnectedAccountProvider.MICROSOFT, scope: 'USER' },
    { provider: ConnectedAccountProvider.EMAIL_GROUP, scope: 'WORKSPACE' },
  ] as const)(
    'clears an alias claimed by $provider and restores it on disconnect',
    async ({ provider, scope }) => {
      const accounts =
        getAppProviderByClassName<ConnectedAccountMetadataService>(
          'ConnectedAccountMetadataService',
        );
      const workspaceId = SEED_APPLE_WORKSPACE_ID;

      await accounts.create({
        id: firstAccountId,
        workspaceId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        provider: ConnectedAccountProvider.GOOGLE,
        handle: `jane-${randomUUID()}@gmail.com`,
        memberEmailAliases: [firstEmail],
      });
      await expectLinks({
        currentEmail: firstEmail,
        expectedMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });

      await accounts.create({
        id: secondAccountId,
        workspaceId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.TIM,
        provider,
        scope,
        handle: firstEmail,
      });
      await expectLinks({
        currentEmail: null,
        expectedMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });

      await accounts.disconnect({ id: secondAccountId, workspaceId });
      await expectLinks({
        currentEmail: firstEmail,
        expectedMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });

      await inWorkspace(async () => {
        await repository('messageChannelMessageAssociation').insert(
          [messageId, ...earlierMessageIds].map((id) => ({
            messageId: id,
            messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.TIM,
            messageExternalId: id,
          })),
        );
        await repository('calendarChannelEventAssociation').insert({
          calendarEventId,
          calendarChannelId: CALENDAR_CHANNEL_DATA_SEED_IDS.TIM,
          eventExternalId: calendarEventId,
        });
      });

      await accounts.delete({ id: firstAccountId, workspaceId });
      await expectLinks({
        currentEmail: null,
        expectedMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });
    },
  );

  it('ignores archived, IMAP and workspace-scoped accounts on a member rematch', async () => {
    const account = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      provider: ConnectedAccountProvider.GOOGLE,
    };
    const accounts = getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    );

    await accounts.insert([
      {
        ...account,
        id: firstAccountId,
        handle: firstEmail,
        archivedAt: new Date(),
        memberEmailAliases: [otherEmail],
      },
      {
        ...account,
        id: secondAccountId,
        handle: nextEmail,
        provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
      },
    ]);

    const matcher = getAppProviderByClassName<WorkspaceMemberHandleService>(
      'WorkspaceMemberHandleService',
    );
    const memberByEmail = await matcher.findWorkspaceMemberIdByHandle(
      SEED_APPLE_WORKSPACE_ID,
    );

    for (const email of [firstEmail, nextEmail, otherEmail]) {
      expect(memberByEmail.has(email)).toBe(false);
    }

    await accounts.update(firstAccountId, {
      archivedAt: null,
      scope: 'WORKSPACE',
    });
    const afterScopeChange = await matcher.findWorkspaceMemberIdByHandle(
      SEED_APPLE_WORKSPACE_ID,
    );

    expect(afterScopeChange.has(firstEmail)).toBe(false);
    expect(afterScopeChange.has(otherEmail)).toBe(false);
  });
});
