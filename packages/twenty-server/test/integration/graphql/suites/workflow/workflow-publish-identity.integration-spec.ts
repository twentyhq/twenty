import request from 'supertest';
import {
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { runCoreWorkflowAsMe } from 'test/integration/graphql/suites/workflow/utils/run-core-workflow-as-me.util';
import { findApplicationIdByUniversalIdentifier } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { clearOAuthRateLimits } from 'test/integration/oauth/utils/clear-oauth-rate-limits.util';
import {
  connectOAuthClient,
  registerOAuthClient,
} from 'test/integration/oauth/utils/connect-oauth-client.util';
import { saveOAuthClientRecordsPermissions } from 'test/integration/oauth/utils/save-oauth-client-records-permissions.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type CoreWorkflowRunIdentityService } from 'src/engine/core-modules/workflow/services/core-workflow-run-identity.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const query = async ({
  document,
  variables,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
}: {
  document: string;
  variables: object;
  token?: string;
}) => {
  const { body } = await request(`http://localhost:${APP_PORT}`)
    .post('/graphql')
    .set('Authorization', `Bearer ${token}`)
    .send({ query: document, variables });

  return body;
};

const activate = ({
  coreWorkflowVersionId,
  token,
}: {
  coreWorkflowVersionId: string;
  token?: string;
}) =>
  query({
    document: `mutation ($id: UUID!) { activateCoreWorkflowVersion(coreWorkflowVersionId: $id) }`,
    variables: { id: coreWorkflowVersionId },
    token,
  });

describe('Publishing a workflow that runs as someone else (e2e)', () => {
  const coreWorkflowIds: string[] = [];

  const setRunningAsJony = async (coreWorkflowId: string) => {
    await global.testDataSource.query(
      `UPDATE core."workflow" SET "runAs" = $2::jsonb WHERE id = $1`,
      [
        coreWorkflowId,
        JSON.stringify({
          authority: {
            type: 'workspaceMember',
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          },
          limits: [],
        }),
      ],
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
  };

  const createDraftRunningAsJony = async (trigger: object) => {
    const created = await createCoreWorkflow({ name: 'Publish identity' });

    coreWorkflowIds.push(created.coreWorkflowId);

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId: created.coreWorkflowVersionId,
      trigger: {
        name: 'Trigger',
        nextStepIds: [],
        position: { x: 0, y: 0 },
        ...trigger,
      },
    });
    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId: created.coreWorkflowVersionId,
      stepType: 'DELAY',
    });
    await setRunningAsJony(created.coreWorkflowId);

    return created;
  };

  afterAll(() => deleteCoreWorkflows({ coreWorkflowIds }));

  it('refuses until the publisher makes it run as themselves', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createDraftRunningAsJony({
        type: 'DATABASE_EVENT',
        settings: { eventName: 'rocket.created', outputSchema: {} },
      });

    const { errors } = await activate({ coreWorkflowVersionId });

    expect(errors[0].extensions.subCode).toBe('RUN_IDENTITY_NOT_HELD');
    expect(errors[0].extensions.userFriendlyMessage).toBe(
      "This workflow runs as Jony Ive. You can't publish as Jony Ive.",
    );

    const { errors: memberErrors } = await runCoreWorkflowAsMe({
      coreWorkflowId,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(memberErrors).toHaveLength(1);

    expect(
      await runCoreWorkflowAsMe({
        coreWorkflowId,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toEqual({ data: { runCoreWorkflowAsMe: true } });

    expect(await activate({ coreWorkflowVersionId })).toEqual({
      data: { activateCoreWorkflowVersion: true },
    });
  });

  it('refuses when someone takes the workflow over while it is being published', async () => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createDraftRunningAsJony({
        type: 'DATABASE_EVENT',
        settings: { eventName: 'rocket.created', outputSchema: {} },
      });

    await runCoreWorkflowAsMe({
      coreWorkflowId,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    const runIdentityService =
      getAppProviderByClassName<CoreWorkflowRunIdentityService>(
        'CoreWorkflowRunIdentityService',
      );
    const findHeldIdentity =
      runIdentityService.findIdentityHeldByCallerOrThrow.bind(
        runIdentityService,
      );
    const findHeldIdentitySpy = jest
      .spyOn(runIdentityService, 'findIdentityHeldByCallerOrThrow')
      .mockImplementationOnce(async (args) => {
        const heldIdentity = await findHeldIdentity(args);

        await setRunningAsJony(coreWorkflowId);

        return heldIdentity;
      });

    try {
      const { errors } = await activate({ coreWorkflowVersionId });

      expect(errors[0].extensions.userFriendlyMessage).toBe(
        'Who this workflow runs as changed, please reload and retry',
      );
    } finally {
      findHeldIdentitySpy.mockRestore();
    }

    const [{ runAs }] = await global.testDataSource.query(
      `SELECT "runAs" FROM core."workflow" WHERE id = $1`,
      [coreWorkflowId],
    );

    expect(runAs.authority.workspaceMemberId).toBe(
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    );
  });

  it('lets anyone publish a manual workflow, which runs as whoever starts it', async () => {
    const { coreWorkflowVersionId } = await createDraftRunningAsJony({
      type: 'MANUAL',
      settings: { outputSchema: {} },
    });

    expect(await activate({ coreWorkflowVersionId })).toEqual({
      data: { activateCoreWorkflowVersion: true },
    });
  });

  it('refuses a limited OAuth client that edits a workflow running as its member without that limit', async () => {
    await clearOAuthRateLimits();
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
      value: true,
      expectToFail: false,
    });

    const { clientId, applicationUniversalIdentifier } =
      await registerOAuthClient('Publish identity client');

    try {
      const clientToken = await connectOAuthClient({
        clientId,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      const applicationId = (await findApplicationIdByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
      }))!;

      await saveOAuthClientRecordsPermissions({
        applicationId,
        recordsPermissions: buildRecordsPermissions(
          (action) => action === 'canReadAllRecords',
        ),
      });

      const { coreWorkflowId, coreWorkflowVersionId } =
        await createCoreWorkflow({ name: 'Publish identity' });

      coreWorkflowIds.push(coreWorkflowId);

      await updateCoreWorkflowVersionTrigger({
        coreWorkflowVersionId,
        trigger: {
          name: 'Trigger',
          nextStepIds: [],
          position: { x: 0, y: 0 },
          type: 'DATABASE_EVENT',
          settings: { eventName: 'rocket.created', outputSchema: {} },
        },
        token: clientToken,
      });
      await createCoreWorkflowVersionStep({
        coreWorkflowVersionId,
        stepType: 'DELAY',
        token: clientToken,
      });

      const { errors } = await activate({
        coreWorkflowVersionId,
        token: clientToken,
      });

      expect(errors[0].extensions.subCode).toBe('RUN_IDENTITY_NOT_HELD');

      expect(await activate({ coreWorkflowVersionId })).toEqual({
        data: { activateCoreWorkflowVersion: true },
      });

      await runCoreWorkflowAsMe({ coreWorkflowId, token: clientToken });

      const [{ runAs }] = await global.testDataSource.query(
        `SELECT "runAs" FROM core."workflow" WHERE id = $1`,
        [coreWorkflowId],
      );

      expect(runAs.limits).toEqual([{ type: 'application', applicationId }]);
    } finally {
      await global.testDataSource.query(
        `DELETE FROM core."appToken" WHERE context->>'clientId' = $1`,
        [clientId],
      );
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED,
        value: false,
        expectToFail: false,
      });
    }
  });
});
