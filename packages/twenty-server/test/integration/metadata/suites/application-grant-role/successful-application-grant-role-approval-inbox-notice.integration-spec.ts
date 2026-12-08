import { randomUUID } from 'node:crypto';

import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

jest.setTimeout(240000);

const TEST_SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

const APPLICATION_UNIVERSAL_IDENTIFIER = randomUUID();
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER = randomUUID();

const findApplicationInboxMessageTexts = async (
  applicationId: string,
): Promise<string[]> => {
  const rows: { textContent: string }[] = await globalThis.testDataSource.query(
    `SELECT part."textContent" FROM "${TEST_SCHEMA_NAME}"."inboxMessagePart" part
     JOIN "${TEST_SCHEMA_NAME}"."inboxMessage" message ON message.id = part."messageId"
     WHERE message."senderApplicationId" = $1 AND part."textContent" IS NOT NULL`,
    [applicationId],
  );

  return rows.map(({ textContent }) => textContent);
};

describe('Application grant approval inbox notice', () => {
  beforeAll(async () => {
    jest.useRealTimers();

    await setApplicationGrantApprovalEnabled(true);
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it('tells approvers what an upgrade asks for', async () => {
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

    const applicationId = await installVersion('1.0.0', {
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

    expect(await findApplicationInboxMessageTexts(applicationId)).toEqual([]);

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

    await expectEventually(async () => {
      const [text] = await findApplicationInboxMessageTexts(applicationId);

      expect(text).toContain('Version 2.0.0 asks for more access:');
      expect(text).toContain('- Read Companies');
      expect(text).toContain('- Use all tools');
      expect(text).toContain(`[[app:${applicationId}:`);
    });
  });
});
