import { randomUUID } from 'node:crypto';

import { findApplicationInboxMessages } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-inbox-messages.util';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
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

    await setApplicationGrantApprovalEnabled(true);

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

    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it('lists what the upgrade asks for and links to the app', async () => {
    await expectEventually(async () => {
      const [message] = await findApplicationInboxMessages(applicationId);

      expect(message?.text).toContain('Version 2.0.0 asks for more access:');
      expect(message?.text).toContain('- Read Companies');
      expect(message?.text).toContain('- Use all tools');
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
});
