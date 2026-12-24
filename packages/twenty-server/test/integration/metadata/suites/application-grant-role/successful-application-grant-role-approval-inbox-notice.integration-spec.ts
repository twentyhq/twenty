import { randomUUID } from 'node:crypto';

import { approveApplicationInboxApprovalCard } from 'test/integration/metadata/suites/application-grant-role/utils/answer-application-inbox-approval-card.util';
import { findApplicationInboxApprovalCards } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-approval-cards.util';
import { findApplicationPendingPermissions } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-pending-permissions.util';
import { findApplicationInboxMessages } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-messages.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

jest.setTimeout(240000);

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const installVersion = (
  version: string,
  request: Parameters<
    typeof installGrantApprovalApplicationVersion
  >[0]['request'],
) =>
  installGrantApprovalApplicationVersion({
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    requestedRoleUniversalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
    version,
    request,
  });

describe('Application grant approval inbox notice', () => {
  let applicationId: string;

  beforeAll(async () => {
    jest.useRealTimers();

    applicationId = await installVersion('1.0.0', {
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.person.universalIdentifier,
            canReadAllRecords: true,
          },
        ],
      },
    });

    await installVersion('2.0.0', {
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadAllRecords: true,
          },
        ],
      },
      canAccessAllTools: true,
    });
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    jest.useFakeTimers();
  });

  it('names the version and links to the app', async () => {
    await expectEventually(async () => {
      const [message] = await findApplicationInboxMessages(applicationId);

      expect(message?.text).toContain('Version 2.0.0 asks for more access.');
      expect(message?.text).toContain(`[[app:${applicationId}:`);
    });
  });

  it('reaches members who can approve and no one else', async () => {
    await expectEventually(async () => {
      const [message] = await findApplicationInboxMessages(applicationId);

      expect(message?.recipientWorkspaceMemberIds).toContain(
        WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      );
      expect(message?.recipientWorkspaceMemberIds).not.toContain(
        WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      );
    });
  });

  it('offers approving exactly what the upgrade asks for in the message', async () => {
    await expectEventually(async () => {
      const [card] = await findApplicationInboxApprovalCards(applicationId);

      expect(card?.toolOutput.result).toMatchObject({
        status: 'pending',
        proposal: {
          toolName: 'approve_application_permissions',
          template: 'application',
          arguments: {
            universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
            version: '2.0.0',
          },
          application: {
            action: 'approvePermissions',
            version: '2.0.0',
            role: {
              canAccessAllTools: true,
              recordsPermissions: {
                objects: [
                  {
                    objectUniversalIdentifier:
                      STANDARD_OBJECTS.company.universalIdentifier,
                    canReadAllRecords: true,
                  },
                ],
              },
            },
          },
        },
      });
    });
  });

  it('approves the pending permissions from the message', async () => {
    const [card] = await findApplicationInboxApprovalCards(applicationId);

    const response = await approveApplicationInboxApprovalCard(card);

    expect(response.body.errors).toBeUndefined();
    expect(
      await findApplicationPendingPermissions({ applicationId }),
    ).toBeNull();

    const [answeredCard] =
      await findApplicationInboxApprovalCards(applicationId);

    expect(answeredCard.toolOutput.result).toMatchObject({
      status: 'approved',
    });
  });
});
