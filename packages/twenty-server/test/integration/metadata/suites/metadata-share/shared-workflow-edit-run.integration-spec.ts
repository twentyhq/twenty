/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  activateCoreWorkflowVersion,
  coreWorkflowGraphqlRequest,
  createCoreWorkflowVersionStep,
  createDraftFromCoreWorkflowVersion,
  deleteCoreWorkflows,
  runCoreWorkflowVersion,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createManualCoreWorkflowDraft } from 'test/integration/graphql/suites/workflow/utils/create-manual-core-workflow-draft.util';
import { findCoreWorkflowById } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-by-id.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { findCommandMenuItems } from 'test/integration/metadata/suites/command-menu-item/utils/find-command-menu-items.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const PRIVATE_WORKFLOW_REFUSAL = 'is private to another member';

type SharedWorkflow = {
  coreWorkflowId: string;
  coreWorkflowVersionId: string;
};

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const createActiveManualWorkflowSharedWithJony =
  async (): Promise<SharedWorkflow> => {
    const { coreWorkflowId, coreWorkflowVersionId } =
      await createManualCoreWorkflowDraft({
        name: `Shared workflow edit and run ${randomUUID()}`,
      });

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });
    await updateCoreWorkflowIsPrivate({
      input: { coreWorkflowId, isPrivate: true },
      expectToFail: false,
    });
    await shareWorkflowWithMember({
      coreWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    return { coreWorkflowId, coreWorkflowVersionId };
  };

const setCoreWorkflowCreator = async ({
  coreWorkflowId,
  userWorkspaceId,
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
}) => {
  await global.testDataSource.query(
    `UPDATE core."workflow" SET "createdByUserWorkspaceId" = $2 WHERE id = $1`,
    [coreWorkflowId, userWorkspaceId],
  );

  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['flatWorkflowMaps']);
};

const updateCoreWorkflow = ({
  input,
  token,
}: {
  input: { coreWorkflowId: string; name?: string; isPrivate?: boolean };
  token: string;
}) =>
  coreWorkflowGraphqlRequest({
    query: `
      mutation UpdateCoreWorkflow($input: UpdateCoreWorkflowInput!) {
        updateCoreWorkflow(input: $input) {
          id
        }
      }
    `,
    variables: { input },
    token,
  });

const testCodeStep = ({
  coreWorkflowVersionId,
  token,
}: {
  coreWorkflowVersionId: string;
  token: string;
}) =>
  coreWorkflowGraphqlRequest({
    query: `
      mutation TestWorkflowCodeStep($input: TestWorkflowCodeStepInput!) {
        testWorkflowCodeStep(input: $input) {
          status
        }
      }
    `,
    variables: {
      input: {
        workflowVersionId: coreWorkflowVersionId,
        code: 'export const main = async () => ({});',
        payload: {},
      },
    },
    token,
  });

const listCommandMenuCoreWorkflowVersionIds = async (token: string) => {
  const { data } = await findCommandMenuItems({
    expectToFail: false,
    gqlFields: 'id coreWorkflowVersionId',
    input: undefined,
    token,
  });

  return data.commandMenuItems.map(
    ({ coreWorkflowVersionId }) => coreWorkflowVersionId,
  );
};

describe('Editing and running a private workflow shared with a member', () => {
  let granteeToken: string;
  let cleanupGrantee: () => Promise<void>;

  const renameAsGrantee = (coreWorkflowId: string) =>
    updateCoreWorkflow({
      input: { coreWorkflowId, name: `Renamed by grantee ${randomUUID()}` },
      token: granteeToken,
    });

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);

    ({ token: granteeToken, cleanup: cleanupGrantee } =
      await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      }));
  });

  afterAll(async () => {
    await cleanupGrantee();
    await setMetadataSharingEnabled(false);
  });

  describe('when its creator can manage workflows', () => {
    let workflow: SharedWorkflow;

    beforeAll(async () => {
      workflow = await createActiveManualWorkflowSharedWithJony();
    });

    afterAll(async () => {
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    });

    it('lets the grantee rename it', async () => {
      await expect(
        renameAsGrantee(workflow.coreWorkflowId),
      ).resolves.toBeDefined();
    });

    it('lets the grantee edit a new draft of it', async () => {
      const draft = await createDraftFromCoreWorkflowVersion({
        coreWorkflowId: workflow.coreWorkflowId,
        coreWorkflowVersionIdToCopy: workflow.coreWorkflowVersionId,
        token: granteeToken,
      });

      await expect(
        createCoreWorkflowVersionStep({
          coreWorkflowVersionId: draft.id,
          stepType: 'FIND_RECORDS',
          token: granteeToken,
        }),
      ).resolves.toBeDefined();
    });

    it('lets the grantee run it', async () => {
      await expect(
        runCoreWorkflowVersion({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).resolves.toEqual(expect.any(String));
    });

    it('lists its manual trigger in the grantee command menu', async () => {
      expect(
        await listCommandMenuCoreWorkflowVersionIds(granteeToken),
      ).toContain(workflow.coreWorkflowVersionId);
    });

    it('does not let the grantee delete it', async () => {
      await expect(
        deleteCoreWorkflows({
          coreWorkflowIds: [workflow.coreWorkflowId],
          token: granteeToken,
        }),
      ).rejects.toThrow(PRIVATE_WORKFLOW_REFUSAL);
    });

    it('does not let the grantee change its privacy', async () => {
      await expect(
        updateCoreWorkflow({
          input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate: false },
          token: granteeToken,
        }),
      ).rejects.toThrow('PRIVATABLE_ENTITY_PRIVACY_CHANGE_NOT_ALLOWED');
    });

    it('takes the edits away from the grantee while the flag is off', async () => {
      await setMetadataSharingEnabled(false);

      try {
        await expect(renameAsGrantee(workflow.coreWorkflowId)).rejects.toThrow(
          PRIVATE_WORKFLOW_REFUSAL,
        );
      } finally {
        await setMetadataSharingEnabled(true);
      }
    });
  });

  describe('when its creator cannot manage workflows', () => {
    let workflow: SharedWorkflow;

    beforeAll(async () => {
      workflow = await createActiveManualWorkflowSharedWithJony();

      await setCoreWorkflowCreator({
        coreWorkflowId: workflow.coreWorkflowId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
      });
    });

    afterAll(async () => {
      await setCoreWorkflowCreator({
        coreWorkflowId: workflow.coreWorkflowId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      });
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    });

    it('still lets the grantee read it', async () => {
      const { data } = await findCoreWorkflowById({
        input: { coreWorkflowId: workflow.coreWorkflowId },
        token: granteeToken,
      });

      expect(data.coreWorkflowById?.id).toBe(workflow.coreWorkflowId);
    });

    it('does not let the grantee rename it, run it or test its code', async () => {
      await expect(renameAsGrantee(workflow.coreWorkflowId)).rejects.toThrow(
        PRIVATE_WORKFLOW_REFUSAL,
      );
      await expect(
        runCoreWorkflowVersion({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).rejects.toThrow(PRIVATE_WORKFLOW_REFUSAL);
      await expect(
        testCodeStep({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).rejects.toThrow(PRIVATE_WORKFLOW_REFUSAL);
    });

    it('keeps its manual trigger out of the grantee command menu', async () => {
      expect(
        await listCommandMenuCoreWorkflowVersionIds(granteeToken),
      ).not.toContain(workflow.coreWorkflowVersionId);
    });
  });
});
