import { randomUUID } from 'node:crypto';

import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findOneOperation } from 'test/integration/graphql/utils/find-one-operation.util';
import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { installGrantApprovalApplicationVersion } from 'test/integration/metadata/suites/application-grant-role/utils/install-grant-approval-application-version.util';
import { setApplicationGrantApprovalEnabled } from 'test/integration/metadata/suites/application-grant-role/utils/set-application-grant-approval-enabled.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.setTimeout(240000);

type PendingAccessApplication = {
  universalIdentifier: string;
  installedRequest: GrantApprovalRoleRequest;
  upgradedRequest: GrantApprovalRoleRequest;
};

const COMPANY_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.company.universalIdentifier;

const COMPANY_PENDING_APPLICATION: PendingAccessApplication = {
  universalIdentifier: randomUUID(),
  installedRequest: {
    recordsPermissions: {
      objects: [
        {
          objectUniversalIdentifier:
            STANDARD_OBJECTS.person.universalIdentifier,
          canReadAllRecords: true,
        },
      ],
    },
  },
  upgradedRequest: {
    recordsPermissions: {
      objects: [
        {
          objectUniversalIdentifier: COMPANY_UNIVERSAL_IDENTIFIER,
          canReadAllRecords: true,
        },
      ],
    },
  },
};

const REFUSAL_DROPPED_APPLICATION: PendingAccessApplication = {
  universalIdentifier: randomUUID(),
  installedRequest: {
    recordsPermissions: {
      canReadAllRecords: true,
      objects: [
        {
          objectUniversalIdentifier: COMPANY_UNIVERSAL_IDENTIFIER,
          canReadAllRecords: false,
        },
      ],
    },
  },
  upgradedRequest: {
    recordsPermissions: { canReadAllRecords: true, objects: [] },
  },
};

const PENDING_ACCESS_APPLICATIONS = [
  COMPANY_PENDING_APPLICATION,
  REFUSAL_DROPPED_APPLICATION,
];

type TestSetup = {
  companyId: string;
  tokenByApplicationUniversalIdentifier: Record<string, string>;
};

type TestContext = {
  application: PendingAccessApplication;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title:
      'an application reading a company its upgrade asks for, before approval',
    context: { application: COMPANY_PENDING_APPLICATION },
  },
  {
    title:
      'an application reading a company whose refusal its upgrade dropped under read-all, before approval',
    context: { application: REFUSAL_DROPPED_APPLICATION },
  },
];

describe('Applications using access that waits for an approval should fail', () => {
  let setup: TestSetup;

  beforeAll(async () => {
    jest.useRealTimers();

    await setApplicationGrantApprovalEnabled(true);

    const tokenByApplicationUniversalIdentifier: Record<string, string> = {};

    for (const application of PENDING_ACCESS_APPLICATIONS) {
      const requestedRoleUniversalIdentifier = randomUUID();

      await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier: application.universalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '1.0.0',
        request: application.installedRequest,
      });

      const applicationId = await installGrantApprovalApplicationVersion({
        applicationUniversalIdentifier: application.universalIdentifier,
        requestedRoleUniversalIdentifier,
        version: '2.0.0',
        request: application.upgradedRequest,
      });

      tokenByApplicationUniversalIdentifier[application.universalIdentifier] =
        await generateApplicationAccessToken({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          applicationId,
        });
    }

    const { data } = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: `Grant pending access company ${randomUUID()}` },
      expectToFail: false,
    });

    setup = {
      companyId: data.createOneResponse.id,
      tokenByApplicationUniversalIdentifier,
    };
  });

  afterAll(async () => {
    await destroyOneOperation({
      objectMetadataSingularName: 'company',
      recordId: setup.companyId,
    });

    for (const application of PENDING_ACCESS_APPLICATIONS) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier: application.universalIdentifier,
      });
    }

    await setApplicationGrantApprovalEnabled(false);

    jest.useFakeTimers();
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse $title',
    async ({ context: { application } }) => {
      const { errors } = await findOneOperation({
        objectMetadataSingularName: 'company',
        gqlFields: 'id',
        filter: { id: { eq: setup.companyId } },
        token:
          setup.tokenByApplicationUniversalIdentifier[
            application.universalIdentifier
          ],
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
    },
  );
});
