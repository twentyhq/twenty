import { randomUUID } from 'node:crypto';

import { findWebPushVapidPublicKey } from 'test/integration/graphql/suites/web-push/utils/find-web-push-vapid-public-key.util';
import { upsertWebPushSubscription } from 'test/integration/graphql/suites/web-push/utils/upsert-web-push-subscription.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { getAgentChatWebPushNotificationTag } from 'twenty-shared/ai';
import { In } from 'typeorm';

import { USER_SESSION_COOKIE_NAME } from 'src/engine/core-modules/user-session/constants/user-session-cookie-name.constant';
import { type UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { type WebPushService } from 'src/engine/core-modules/web-push/services/web-push.service';
import { WebPushSubscriptionEntity } from 'src/engine/core-modules/web-push/web-push-subscription.entity';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';

export const captureAgentChatWebPushNotifications = async ({
  members,
}: {
  members: (keyof typeof USER_DATA_SEED_IDS)[];
}) => {
  const vapidPublicKey = await findWebPushVapidPublicKey();
  const userSessionService =
    getAppProviderByClassName<UserSessionService>('UserSessionService');
  const endpoints = await Promise.all(
    members.map(async (member) => {
      const { sessionToken } = await userSessionService.createSession({
        userId: USER_DATA_SEED_IDS[member],
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS[member],
        authProvider: AuthProviderEnum.Password,
      });
      const endpoint = `https://fcm.googleapis.com/fcm/send/agent-chat-push-${randomUUID()}`;
      const response = await upsertWebPushSubscription({
        cookieHeader: `${USER_SESSION_COOKIE_NAME}=${sessionToken}`,
        vapidPublicKey,
        endpoint,
      });

      expect(response.body.errors).toBeUndefined();

      return endpoint;
    }),
  );
  const sendNotification = jest
    .spyOn(
      getAppProviderByClassName<WebPushService>('WebPushService'),
      'sendNotification',
    )
    .mockResolvedValue();

  return {
    findNotifications: (threadId: string) =>
      sendNotification.mock.calls
        .map(([{ userId, notification }]) => ({ userId, ...notification }))
        .filter(
          ({ tag }) => tag === getAgentChatWebPushNotificationTag(threadId),
        ),
    clearNotifications: () => sendNotification.mockClear(),
    removeSubscriptions: () =>
      getCoreRepository<WebPushSubscriptionEntity>(
        WebPushSubscriptionEntity,
      ).delete({ endpoint: In(endpoints) }),
  };
};
