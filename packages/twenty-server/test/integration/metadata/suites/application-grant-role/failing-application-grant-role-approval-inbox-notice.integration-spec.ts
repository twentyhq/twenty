import { randomUUID } from 'node:crypto';

import { findApplicationInboxMessages } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-messages.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setAiChatInboxEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-ai-chat-inbox-enabled.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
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
    title: 'an upgrade while grant approval is disabled',
    context: {
      upgradeRequest: COMPANY_READ_REQUEST,
      disableDuringUpgrade: () => setApplicationGrantApprovalEnabled(false),
      restoreAfterUpgrade: () => setApplicationGrantApprovalEnabled(true),
    },
  },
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

  beforeAll(async () => {
    jest.useRealTimers();

    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    for (const applicationUniversalIdentifier of applicationUniversalIdentifiers) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }

    await setAiChatInboxEnabled(true);
    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should not notify for $title',
    async ({
      context: { upgradeRequest, disableDuringUpgrade, restoreAfterUpgrade },
    }) => {
      const applicationUniversalIdentifier = randomUUID();
      const requestedRoleUniversalIdentifier = randomUUID();

      applicationUniversalIdentifiers.push(applicationUniversalIdentifier);

      const installVersion = (
        version: string,
        request: GrantApprovalRoleRequest,
      ) =>
        installGrantApprovalApplicationVersion({
          applicationUniversalIdentifier,
          requestedRoleUniversalIdentifier,
          version,
          request,
        });

      const applicationId = await installVersion('1.0.0', PERSON_READ_REQUEST);

      await disableDuringUpgrade?.();
      await installVersion('2.0.0', upgradeRequest);
      await restoreAfterUpgrade?.();

      // A later notified upgrade proves the earlier one had its chance to send
      await installVersion('3.0.0', COMPANY_READ_AND_TOOLS_REQUEST);

      await expectEventually(async () => {
        const messages = await findApplicationInboxMessages(applicationId);

        expect(messages).toHaveLength(1);
        expect(messages[0].text).toContain(
          'Version 3.0.0 asks for more access:',
        );
      });
    },
  );
});
