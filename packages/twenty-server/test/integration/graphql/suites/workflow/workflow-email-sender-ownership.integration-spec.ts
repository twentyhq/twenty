import { randomUUID } from 'node:crypto';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  createDraftFromCoreWorkflowVersion,
  deleteCoreWorkflows,
  findCoreWorkflowVersion,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';

import { CONNECTED_ACCOUNT_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/connected-account-data-seeds.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type EmailStep = {
  id: string;
  type: string;
  settings: {
    input: { connectedAccountId: string; subject: string } & Record<
      string,
      unknown
    >;
  } & Record<string, unknown>;
} & Record<string, unknown>;

const SENDER_REJECTED = /cannot be used as this step's sender/;

describe('Email step sender ownership on save (integration)', () => {
  let originalMemberRoleId: string;
  let workflowsRoleId: string;
  let coreWorkflowId: string;
  let coreWorkflowVersionId: string;
  let stepId: string;

  const readStep = async (versionId = coreWorkflowVersionId) => {
    const { steps } = await findCoreWorkflowVersion<EmailStep>({
      coreWorkflowVersionId: versionId,
    });

    return (steps ?? []).find((step) => step.id === stepId);
  };

  const saveStep = async ({
    connectedAccountId,
    subject = 'Hello',
    token,
  }: {
    connectedAccountId: string;
    subject?: string;
    token?: string;
  }) => {
    const step = await readStep();

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...step,
        settings: {
          ...step?.settings,
          input: { ...step?.settings.input, connectedAccountId, subject },
        },
      },
      token,
    });
  };

  beforeAll(async () => {
    // The workflow API requires the WORKFLOWS permission, which the seeded Member role lacks
    const memberRole = await findOneRoleByLabel({ label: 'Member' });

    originalMemberRoleId = memberRole.id;

    const { data: createdRole } = await createOneRole({
      expectToFail: false,
      input: {
        label: `Email sender member ${randomUUID()}`,
        description: 'Member plus the WORKFLOWS permission flag',
        icon: 'IconSettingsAutomation',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: true,
        canSoftDeleteAllObjectRecords: true,
        canDestroyAllObjectRecords: true,
        canBeAssignedToUsers: true,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: false,
      },
    });

    workflowsRoleId = createdRole.createOneRole.id;

    await upsertPermissionFlags({
      expectToFail: false,
      input: {
        roleId: workflowsRoleId,
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      },
    });
    await updateWorkspaceMemberRole({
      expectToFail: false,
      input: {
        roleId: workflowsRoleId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      },
    });

    ({ coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: `Email sender ownership ${randomUUID()}`,
    }));

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Manual Trigger',
        type: 'MANUAL',
        settings: { outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    const step = await createCoreWorkflowVersionStep<EmailStep>({
      coreWorkflowVersionId,
      stepType: 'SEND_EMAIL',
    });

    stepId = step.id;

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...step,
        settings: {
          ...step.settings,
          input: {
            ...step.settings.input,
            recipients: { to: 'someone@example.com', cc: '', bcc: '' },
          },
        },
      },
    });
  });

  afterAll(async () => {
    if (isDefined(coreWorkflowId)) {
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }

    if (isDefined(workflowsRoleId)) {
      await updateWorkspaceMemberRole({
        expectToFail: false,
        input: {
          roleId: originalMemberRoleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: workflowsRoleId },
      });
    }
  });

  it('saves a sender that is the member own account', async () => {
    await saveStep({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
    });

    expect((await readStep())?.settings.input.connectedAccountId).toBe(
      CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
    );
  });

  it("rejects another member's personal account and leaves the step unchanged", async () => {
    await expect(
      saveStep({ connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY }),
    ).rejects.toThrow(SENDER_REJECTED);

    expect((await readStep())?.settings.input.connectedAccountId).toBe(
      CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
    );
  });

  it('saves a workspace account owned by another member', async () => {
    await saveStep({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY_SHARED,
    });

    expect((await readStep())?.settings.input.connectedAccountId).toBe(
      CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY_SHARED,
    );

    await saveStep({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
    });
  });

  it('lets another member edit the step while it keeps its sender', async () => {
    await saveStep({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
      subject: 'Edited by Jony',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect((await readStep())?.settings.input).toMatchObject({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
      subject: 'Edited by Jony',
    });
  });

  it('lets another member switch to their own account, but not back', async () => {
    await saveStep({
      connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    await expect(
      saveStep({
        connectedAccountId: CONNECTED_ACCOUNT_DATA_SEED_IDS.JANE,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      }),
    ).rejects.toThrow(SENDER_REJECTED);

    expect((await readStep())?.settings.input.connectedAccountId).toBe(
      CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY,
    );
  });

  it('keeps the saved sender when a draft is copied from the version', async () => {
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    const draft = await createDraftFromCoreWorkflowVersion({
      coreWorkflowId,
      coreWorkflowVersionIdToCopy: coreWorkflowVersionId,
    });

    expect((await readStep(draft.id))?.settings.input.connectedAccountId).toBe(
      CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY,
    );
  });
});
