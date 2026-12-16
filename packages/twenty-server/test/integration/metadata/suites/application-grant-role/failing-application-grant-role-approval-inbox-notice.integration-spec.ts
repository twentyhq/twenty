import { randomUUID } from 'node:crypto';

import { approveApplicationInboxApprovalCard } from 'test/integration/metadata/suites/application-grant-role/utils/answer-application-inbox-approval-card.util';
import { findApplicationInboxApprovalCards } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-approval-cards.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { findApplicationInboxMessages } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-messages.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setAiChatInboxEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-ai-chat-inbox-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

jest.setTimeout(240000);

const PERSON_READ_REQUEST: GrantApprovalRoleRequest = {
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        canReadAllRecords: true,
      },
    ],
  },
};

const COMPANY_READ_REQUEST: GrantApprovalRoleRequest = {
  recordsPermissions: {
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
        canReadAllRecords: true,
      },
    ],
  },
};

const COMPANY_READ_AND_TOOLS_REQUEST: GrantApprovalRoleRequest = {
  ...COMPANY_READ_REQUEST,
  canAccessAllTools: true,
};

type TestContext = {
  upgradeRequest: GrantApprovalRoleRequest;
  disableDuringUpgrade?: () => Promise<unknown>;
  restoreAfterUpgrade?: () => Promise<unknown>;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'an upgrade while the inbox is disabled',
    context: {
      upgradeRequest: COMPANY_READ_REQUEST,
      disableDuringUpgrade: () => setAiChatInboxEnabled(false),
      restoreAfterUpgrade: () => setAiChatInboxEnabled(true),
    },
  },
  {
    title: 'an upgrade that asks for nothing new',
    context: { upgradeRequest: PERSON_READ_REQUEST },
  },
];

describe('Application grant approval inbox notices should not be sent', () => {
  const applicationUniversalIdentifiers: string[] = [];

  const createInstallVersion = () => {
    const applicationUniversalIdentifier = randomUUID();
    const requestedRoleUniversalIdentifier = randomUUID();

    applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

    return ({
      version,
      request,
    }: {
      version: string;
      request: GrantApprovalRoleRequest;
    }) =>
      installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier,
        requestedRoleUniversalIdentifier,
        version,
        request,
      });
  };

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }

    await setAiChatInboxEnabled(true);

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should not notify for $title',
    async ({
      context: { upgradeRequest, disableDuringUpgrade, restoreAfterUpgrade },
    }) => {
      const installVersion = createInstallVersion();

      const applicationId = await installVersion({
        version: '1.0.0',
        request: PERSON_READ_REQUEST,
      });

      await disableDuringUpgrade?.();
      await installVersion({ version: '2.0.0', request: upgradeRequest });
      await restoreAfterUpgrade?.();

      // A later notified upgrade proves the earlier one had its chance to send
      await installVersion({
        version: '3.0.0',
        request: COMPANY_READ_AND_TOOLS_REQUEST,
      });

      await expectEventually(async () => {
        const messages = await findApplicationInboxMessages(applicationId);

        expect(messages).toHaveLength(1);
        expect(messages[0].text).toContain(
          'Version 3.0.0 asks for more access.',
        );
      });
    },
  );

  it('should not leave the card of a version the app was upgraded from open', async () => {
    const installVersion = createInstallVersion();

    const applicationId = await installVersion({
      version: '1.0.0',
      request: PERSON_READ_REQUEST,
    });

    await installVersion({ version: '2.0.0', request: COMPANY_READ_REQUEST });
    await installVersion({
      version: '3.0.0',
      request: COMPANY_READ_AND_TOOLS_REQUEST,
    });

    await expectEventually(async () => {
      const cards = await findApplicationInboxApprovalCards(applicationId);

      expect(cards.map(({ toolOutput }) => toolOutput.result)).toMatchObject([
        { status: 'skipped', proposal: { arguments: { version: '2.0.0' } } },
        { status: 'pending', proposal: { arguments: { version: '3.0.0' } } },
      ]);
    });

    const [outdatedCard] =
      await findApplicationInboxApprovalCards(applicationId);

    const response = await approveApplicationInboxApprovalCard(outdatedCard);

    expect(response.body.errors).toBeDefined();
    expect(
      await findApplicationPendingPermissions({ applicationId }),
    ).toMatchObject({ canAccessAllTools: true });
  });

  it('should not let the application approve its own pending permissions', async () => {
    const installVersion = createInstallVersion();
    const withAiFlag = (request: GrantApprovalRoleRequest) => ({
      ...request,
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });

    const applicationId = await installVersion({
      version: '1.0.0',
      request: withAiFlag(PERSON_READ_REQUEST),
    });

    await installVersion({
      version: '2.0.0',
      request: withAiFlag(COMPANY_READ_REQUEST),
    });

    await expectEventually(async () => {
      expect(
        await findApplicationInboxApprovalCards(applicationId),
      ).toHaveLength(1);
    });

    const [card] = await findApplicationInboxApprovalCards(applicationId);
    const { applicationAccessToken } =
      await generateAppleAdminApplicationTokenPair({ applicationId });

    await approveApplicationInboxApprovalCard({
      ...card,
      accessToken: applicationAccessToken.token,
    });

    const [answeredCard] =
      await findApplicationInboxApprovalCards(applicationId);

    expect(answeredCard.toolOutput.result.status).not.toBe('approved');
    expect(
      await findApplicationPendingPermissions({ applicationId }),
    ).toMatchObject({
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadAllRecords: true,
          },
        ],
      },
    });
  });
});
