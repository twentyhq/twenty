import { deleteConnectedAccount } from 'test/integration/graphql/suites/user-session/utils/delete-connected-account.util';
import { disconnectConnectedAccount } from 'test/integration/graphql/suites/user-session/utils/disconnect-connected-account.util';
import { updateCalendarChannel } from 'test/integration/graphql/suites/user-session/utils/update-calendar-channel.util';
import { updateMessageChannel } from 'test/integration/graphql/suites/user-session/utils/update-message-channel.util';
import { updateMessageFolder } from 'test/integration/graphql/suites/user-session/utils/update-message-folder.util';
import { updateMessageFolders } from 'test/integration/graphql/suites/user-session/utils/update-message-folders.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { isDefined } from 'twenty-shared/utils';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { CALENDAR_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/calendar-channel-seed-ids.constant';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { MESSAGE_FOLDER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-folder-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { CONNECTED_ACCOUNT_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/connected-account-data-seeds.constant';

type GlobalTestContext = {
  application: ApplicationWithVariable;
  userBoundToken: string;
  unboundToken: string;
};

type TestContext = {
  token: (globalContext: GlobalTestContext) => string;
};

const applicationTokenTestCases: EachTestingContext<TestContext>[] = [
  {
    title: 'with an application token bound to the admin',
    context: { token: (globalContext) => globalContext.userBoundToken },
  },
  {
    title: 'with an application token bound to nobody',
    context: { token: (globalContext) => globalContext.unboundToken },
  },
];

const findJaneMessageChannel = () =>
  getCoreRepository<MessageChannelEntity>(MessageChannelEntity).findOne({
    where: { id: MESSAGE_CHANNEL_DATA_SEED_IDS.JANE },
  });

const findJaneCalendarChannel = () =>
  getCoreRepository<CalendarChannelEntity>(CalendarChannelEntity).findOne({
    where: { id: CALENDAR_CHANNEL_DATA_SEED_IDS.JANE },
  });

const findJaneInboxFolder = () =>
  getCoreRepository<MessageFolderEntity>(MessageFolderEntity).findOne({
    where: { id: MESSAGE_FOLDER_DATA_SEED_IDS.JANE_INBOX },
  });

const findJaneConnectedAccount = () =>
  getCoreRepository<ConnectedAccountEntity>(ConnectedAccountEntity).findOne({
    where: { id: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE },
  });

describe('Connected account settings with an application token should fail', () => {
  let globalTestContext: GlobalTestContext;

  beforeAll(async () => {
    const application = await setupApplicationWithVariable({
      name: 'Connected Account Settings Probe',
      variableKey: 'CONNECTED_ACCOUNT_SETTINGS_PROBE',
    });

    const [userBoundTokenPair, unboundTokenPair] = await Promise.all([
      generateAppleAdminApplicationTokenPair({ applicationId: application.id }),
      generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: application.id,
      }),
    ]);

    globalTestContext = {
      application,
      userBoundToken: userBoundTokenPair.applicationAccessToken.token,
      unboundToken: unboundTokenPair.applicationAccessToken.token,
    };
  }, 120000);

  afterAll(async () => {
    if (!isDefined(globalTestContext)) {
      return;
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.application.universalIdentifier,
    });
  });

  describe.each(eachTestingContextFilter(applicationTokenTestCases))(
    '$title',
    ({ context }) => {
      it('should refuse to update the message channel, which is unchanged', async () => {
        const messageChannelBefore = await findJaneMessageChannel();

        const { errors } = await updateMessageChannel({
          input: {
            id: MESSAGE_CHANNEL_DATA_SEED_IDS.JANE,
            update: { isSyncEnabled: !messageChannelBefore?.isSyncEnabled },
          },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneMessageChannel()).toEqual(messageChannelBefore);
      });

      it('should refuse to update the calendar channel, which is unchanged', async () => {
        const calendarChannelBefore = await findJaneCalendarChannel();

        const { errors } = await updateCalendarChannel({
          input: {
            id: CALENDAR_CHANNEL_DATA_SEED_IDS.JANE,
            update: { isSyncEnabled: !calendarChannelBefore?.isSyncEnabled },
          },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneCalendarChannel()).toEqual(calendarChannelBefore);
      });

      it('should refuse to update a message folder, which is unchanged', async () => {
        const messageFolderBefore = await findJaneInboxFolder();

        const { errors } = await updateMessageFolder({
          input: {
            id: MESSAGE_FOLDER_DATA_SEED_IDS.JANE_INBOX,
            update: { isSynced: !messageFolderBefore?.isSynced },
          },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneInboxFolder()).toEqual(messageFolderBefore);
      });

      it('should refuse to update message folders, which are unchanged', async () => {
        const messageFolderBefore = await findJaneInboxFolder();

        const { errors } = await updateMessageFolders({
          input: {
            ids: [MESSAGE_FOLDER_DATA_SEED_IDS.JANE_INBOX],
            update: { isSynced: !messageFolderBefore?.isSynced },
          },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneInboxFolder()).toEqual(messageFolderBefore);
      });

      it('should refuse to disconnect the connected account, which keeps its credentials', async () => {
        const connectedAccountBefore = await findJaneConnectedAccount();

        const { errors } = await disconnectConnectedAccount({
          input: { id: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneConnectedAccount()).toEqual(
          connectedAccountBefore,
        );
      });

      it('should refuse to delete the connected account, which still exists', async () => {
        const { errors } = await deleteConnectedAccount({
          input: { id: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE },
          token: context.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });

        expect(await findJaneConnectedAccount()).not.toBeNull();
      });
    },
  );
});
