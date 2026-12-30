/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  activateCoreWorkflowVersion,
  coreWorkflowGraphqlRequest,
  createCoreWorkflowVersionStep,
  createDraftFromCoreWorkflowVersion,
  deleteCoreWorkflows,
  runCoreWorkflowVersion,
  testWorkflowCodeStep,
  updateCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createManualCoreWorkflowDraft } from 'test/integration/graphql/suites/workflow/utils/create-manual-core-workflow-draft.util';
import { findCoreWorkflowById } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-by-id.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { currentUser } from 'test/integration/graphql/suites/user-session/utils/current-user.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { findCommandMenuItems } from 'test/integration/metadata/suites/command-menu-item/utils/find-command-menu-items.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const NOT_READABLE_REFUSAL = "'workflow.read' is not permitted";
const NOT_RUNNABLE_REFUSAL = "'workflow.run' is not permitted";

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
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    return { coreWorkflowId, coreWorkflowVersionId };
  };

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
  beforeAll(async () => {
    await setMetadataSharingEnabled(true);
  });

  afterAll(async () => {
    await setMetadataSharingEnabled(false);
  });

  describe('when the grantee can manage workflows', () => {
    let granteeToken: string;
    let cleanupGrantee: () => Promise<void>;
    let workflow: SharedWorkflow;

    const renameAsGrantee = (coreWorkflowId: string) =>
      updateCoreWorkflow({
        input: { coreWorkflowId, name: `Renamed by grantee ${randomUUID()}` },
        token: granteeToken,
      });

    beforeAll(async () => {
      ({ token: granteeToken, cleanup: cleanupGrantee } =
        await arrangeMemberWithPermissionFlags({
          permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
        }));

      workflow = await createActiveManualWorkflowSharedWithJony();
    });

    afterAll(async () => {
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
      await cleanupGrantee();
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
      ).rejects.toThrow("'workflow.delete' is not permitted");
    });

    it('does not let the grantee change its privacy', async () => {
      await expect(
        updateCoreWorkflow({
          input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate: false },
          token: granteeToken,
        }),
      ).rejects.toThrow('PRIVATABLE_ENTITY_PRIVACY_CHANGE_NOT_ALLOWED');
    });

    it('takes renaming, running and code tests away from the grantee while the flag is off', async () => {
      await setMetadataSharingEnabled(false);

      try {
        await expect(renameAsGrantee(workflow.coreWorkflowId)).rejects.toThrow(
          NOT_READABLE_REFUSAL,
        );
        await expect(
          runCoreWorkflowVersion({
            coreWorkflowVersionId: workflow.coreWorkflowVersionId,
            token: granteeToken,
          }),
        ).rejects.toThrow(NOT_READABLE_REFUSAL);
        await expect(
          testWorkflowCodeStep({
            coreWorkflowVersionId: workflow.coreWorkflowVersionId,
            code: 'export const main = async () => ({});',
            token: granteeToken,
          }),
        ).rejects.toThrow(NOT_READABLE_REFUSAL);
      } finally {
        await setMetadataSharingEnabled(true);
      }
    });
  });

  describe('when the grantee role gives no workflow access', () => {
    let granteeToken: string;
    let cleanupGrantee: () => Promise<void>;
    let workflow: SharedWorkflow;

    const shareAs = (accessLevel: MetadataShareAccessLevel) =>
      shareWorkflowWithMember({
        coreWorkflowId: workflow.coreWorkflowId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        accessLevel,
      });

    const findAsGrantee = () =>
      findCoreWorkflowById({
        input: { coreWorkflowId: workflow.coreWorkflowId },
        token: granteeToken,
      });

    const runAsGrantee = () =>
      runCoreWorkflowVersion({
        coreWorkflowVersionId: workflow.coreWorkflowVersionId,
        token: granteeToken,
      });

    const renameAsGrantee = () =>
      updateCoreWorkflow({
        input: {
          coreWorkflowId: workflow.coreWorkflowId,
          name: `Renamed by grantee ${randomUUID()}`,
        },
        token: granteeToken,
      });

    beforeAll(async () => {
      ({ token: granteeToken, cleanup: cleanupGrantee } =
        await arrangeMemberWithPermissionFlags({ permissionFlagKeys: [] }));

      workflow = await createActiveManualWorkflowSharedWithJony();
    });

    afterAll(async () => {
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
      await cleanupGrantee();
    });

    it('tells the grantee which workflow actions they can use', async () => {
      await shareAs(MetadataShareAccessLevel.VIEWER);

      const { data } = await currentUser({
        token: granteeToken,
        gqlFields: 'currentUserWorkspace { permissionFlags }',
        expectToFail: false,
      });
      const permissionFlags =
        data.currentUser.currentUserWorkspace?.permissionFlags;

      expect(permissionFlags).toContain('WORKFLOW_READ');
      expect(permissionFlags).not.toContain('WORKFLOW_RUN');
    });

    it('lets a viewer open it, not run or edit it', async () => {
      await shareAs(MetadataShareAccessLevel.VIEWER);

      const { data } = await findAsGrantee();

      expect(data.coreWorkflowById?.id).toBe(workflow.coreWorkflowId);
      expect(
        await listCommandMenuCoreWorkflowVersionIds(granteeToken),
      ).not.toContain(workflow.coreWorkflowVersionId);
      await expect(runAsGrantee()).rejects.toThrow(
        PermissionsExceptionMessage.PERMISSION_DENIED,
      );
      await expect(renameAsGrantee()).rejects.toThrow(
        PermissionsExceptionMessage.PERMISSION_DENIED,
      );
    });

    it('lets a runner run it from the command menu, not edit it', async () => {
      await shareAs(MetadataShareAccessLevel.RUNNER);

      expect(
        await listCommandMenuCoreWorkflowVersionIds(granteeToken),
      ).toContain(workflow.coreWorkflowVersionId);
      await expect(runAsGrantee()).resolves.toEqual(expect.any(String));
      await expect(renameAsGrantee()).rejects.toThrow(
        PermissionsExceptionMessage.PERMISSION_DENIED,
      );
    });

    it('lets an editor edit it, not delete it', async () => {
      await shareAs(MetadataShareAccessLevel.EDITOR);

      await expect(renameAsGrantee()).resolves.toBeDefined();
      await expect(
        deleteCoreWorkflows({
          coreWorkflowIds: [workflow.coreWorkflowId],
          token: granteeToken,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });

    it('keeps the share when the workflow opens to the workspace', async () => {
      await shareAs(MetadataShareAccessLevel.RUNNER);
      await updateCoreWorkflowIsPrivate({
        input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate: false },
        expectToFail: false,
      });

      try {
        await expect(runAsGrantee()).resolves.toEqual(expect.any(String));
      } finally {
        await updateCoreWorkflowIsPrivate({
          input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate: true },
          expectToFail: false,
        });
      }
    });

    it('does not open other workflows to the grantee', async () => {
      await shareAs(MetadataShareAccessLevel.EDITOR);

      const otherWorkflow = await createManualCoreWorkflowDraft({
        name: `Not shared ${randomUUID()}`,
      });

      try {
        await expect(
          updateCoreWorkflow({
            input: {
              coreWorkflowId: otherWorkflow.coreWorkflowId,
              name: 'Renamed',
            },
            token: granteeToken,
          }),
        ).rejects.toThrow(NOT_READABLE_REFUSAL);
      } finally {
        await deleteCoreWorkflows({
          coreWorkflowIds: [otherWorkflow.coreWorkflowId],
        });
      }
    });

    it('does not open endpoints that act on no workflow to the grantee', async () => {
      await shareAs(MetadataShareAccessLevel.EDITOR);

      await expect(
        coreWorkflowGraphqlRequest({
          query: `
            mutation TestHttpRequest($input: TestHttpRequestInput!) {
              testHttpRequest(input: $input) { success }
            }
          `,
          variables: { input: { url: 'https://example.com', method: 'GET' } },
          token: granteeToken,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
      await expect(
        coreWorkflowGraphqlRequest({
          query: `
            query WorkflowStepConnectedAccountHandle($id: UUID!) {
              workflowStepConnectedAccountHandle(connectedAccountId: $id) { id }
            }
          `,
          variables: { id: randomUUID() },
          token: granteeToken,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });
  });

  describe('when the grantee can only read other workflows', () => {
    it.each(['stopWorkflowRun', 'retryWorkflowRun'])(
      'does not open %s on the runs of other workflows',
      async (mutationName) => {
        const { token, cleanup } = await arrangeMemberWithPermissionFlags({
          permissionFlagKeys: [ItemPermissionFlag.WORKFLOW_READ],
        });
        const sharedWorkflow = await createActiveManualWorkflowSharedWithJony();
        const otherWorkflow = await createManualCoreWorkflowDraft({
          name: `Readable by everyone ${randomUUID()}`,
        });

        const actOnRunOf = async ({ coreWorkflowVersionId }: SharedWorkflow) =>
          coreWorkflowGraphqlRequest({
            query: `
              mutation ActOnRun($workflowRunId: UUID!) {
                ${mutationName}(workflowRunId: $workflowRunId) { id }
              }
            `,
            variables: {
              workflowRunId: await runCoreWorkflowVersion({
                coreWorkflowVersionId,
              }),
            },
            token,
          });

        try {
          await expect(actOnRunOf(sharedWorkflow)).resolves.toBeDefined();
          await expect(actOnRunOf(otherWorkflow)).rejects.toThrow(
            NOT_RUNNABLE_REFUSAL,
          );
        } finally {
          await deleteCoreWorkflows({
            coreWorkflowIds: [
              sharedWorkflow.coreWorkflowId,
              otherWorkflow.coreWorkflowId,
            ],
          });
          await cleanup();
        }
      },
    );
  });
});
