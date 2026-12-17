import {
  ConnectedAccountProvider,
  WebhookSubscriptionChannelType,
  WebhookSubscriptionStatus,
} from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { RevokeWebhookSubscriptionJob } from 'src/modules/connected-account/webhook-subscription-manager/jobs/revoke-webhook-subscription.job';
import { type WebhookSubscriptionChannelReference } from 'src/modules/connected-account/webhook-subscription-manager/types/webhook-subscription-channel-reference.type';

import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { enqueueJobAndDrain } from 'test/integration/utils/enqueue-job-and-drain.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

const HANDLE = 'google-webhook-revocation-auth@apple.dev';

describe('Google webhook subscription revocation (integration)', () => {
  const google = setupGoogleMock({ handle: HANDLE });

  let account: Awaited<ReturnType<typeof connectMessagingAccount>>;
  let workspaceId: string;

  const setWorkspaceActivationStatus = (
    activationStatus: WorkspaceActivationStatus,
  ) =>
    getCoreRepository<WorkspaceEntity>(WorkspaceEntity).update(
      { id: workspaceId },
      { activationStatus },
    );

  const findChannelWebhookSubscriptionStatus = async (
    channelType: WebhookSubscriptionChannelType,
  ) => {
    const { webhookSubscriptionStatus } =
      channelType === WebhookSubscriptionChannelType.MESSAGING
        ? await getCoreRepository<MessageChannelEntity>(
            MessageChannelEntity,
          ).findOneByOrFail({ id: account.channelId })
        : await getCoreRepository<CalendarChannelEntity>(
            CalendarChannelEntity,
          ).findOneByOrFail({ id: account.calendarChannelId });

    return webhookSubscriptionStatus;
  };

  beforeAll(async () => {
    account = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    ({ workspaceId } = await getCoreRepository<CalendarChannelEntity>(
      CalendarChannelEntity,
    ).findOneByOrFail({ id: account.calendarChannelId }));

    await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).update(
      { id: account.channelId },
      { webhookSubscriptionStatus: WebhookSubscriptionStatus.ACTIVE },
    );
    await getCoreRepository<CalendarChannelEntity>(
      CalendarChannelEntity,
    ).update(
      { id: account.calendarChannelId },
      {
        webhookSubscriptionStatus: WebhookSubscriptionStatus.ACTIVE,
        webhookSubscriptionExternalId: 'google-calendar-watch-channel',
        webhookSubscriptionExternalResourceId: 'google-calendar-watch-resource',
      },
    );
    await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).update(
      { id: account.connectedAccountId },
      { lastCredentialsRefreshedAt: null },
    );
    await setWorkspaceActivationStatus(WorkspaceActivationStatus.SUSPENDED);
  }, 120000);

  afterAll(async () => {
    await setWorkspaceActivationStatus(WorkspaceActivationStatus.ACTIVE);
    await account?.cleanup();
  });

  it.each([
    WebhookSubscriptionChannelType.MESSAGING,
    WebhookSubscriptionChannelType.CALENDAR,
  ])(
    'expires the %s subscription of a suspended workspace once Google revokes the refresh token',
    async (channelType) => {
      google.declineTokenRefresh();

      await enqueueJobAndDrain<WebhookSubscriptionChannelReference>({
        queue: MessageQueue.webhookQueue,
        jobName: RevokeWebhookSubscriptionJob.name,
        data: {
          channelType,
          channelId:
            channelType === WebhookSubscriptionChannelType.MESSAGING
              ? account.channelId
              : account.calendarChannelId,
          workspaceId,
        },
        scope: { workspaceId, isWorkspaceJob: true },
      });

      expect(await findChannelWebhookSubscriptionStatus(channelType)).toBe(
        WebhookSubscriptionStatus.EXPIRED,
      );
    },
    60000,
  );
});
