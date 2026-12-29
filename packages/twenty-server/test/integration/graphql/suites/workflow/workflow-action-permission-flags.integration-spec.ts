import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  deleteCoreWorkflows,
  runCoreWorkflowVersion,
  updateCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createManualCoreWorkflowDraft } from 'test/integration/graphql/suites/workflow/utils/create-manual-core-workflow-draft.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';

describe('A role holding single workflow actions', () => {
  let memberToken: string;
  let cleanupMember: () => Promise<void>;
  let workflow: { coreWorkflowId: string; coreWorkflowVersionId: string };

  beforeAll(async () => {
    workflow = await createManualCoreWorkflowDraft({
      name: 'Workflow run without edit',
    });
    await activateCoreWorkflowVersion({
      coreWorkflowVersionId: workflow.coreWorkflowVersionId,
    });

    ({ token: memberToken, cleanup: cleanupMember } =
      await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [
          ItemPermissionFlag.WORKFLOW_READ,
          ItemPermissionFlag.WORKFLOW_RUN,
        ],
      }));
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    await cleanupMember?.();
  });

  it('allows the action it holds', async () => {
    await expect(
      runCoreWorkflowVersion({
        coreWorkflowVersionId: workflow.coreWorkflowVersionId,
        token: memberToken,
      }),
    ).resolves.toEqual(expect.any(String));
  });

  it.each([
    [
      'edit',
      () =>
        updateCoreWorkflow({
          input: { coreWorkflowId: workflow.coreWorkflowId, name: 'Renamed' },
          token: memberToken,
        }),
    ],
    ['create', () => createCoreWorkflow({ name: 'New', token: memberToken })],
    [
      'delete',
      () =>
        deleteCoreWorkflows({
          coreWorkflowIds: [workflow.coreWorkflowId],
          token: memberToken,
        }),
    ],
  ])('refuses to %s', async (_action, attempt) => {
    await expect(attempt()).rejects.toThrow(
      PermissionsExceptionMessage.PERMISSION_DENIED,
    );
  });
});
