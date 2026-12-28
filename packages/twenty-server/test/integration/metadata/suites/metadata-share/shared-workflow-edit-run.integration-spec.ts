/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  activateCoreWorkflowVersion,
  createCoreWorkflowVersionStep,
  createDraftFromCoreWorkflowVersion,
  deactivateCoreWorkflowVersion,
  deleteCoreWorkflows,
  runCoreWorkflowVersion,
  testWorkflowCodeStep,
  updateCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createManualCoreWorkflowDraft } from 'test/integration/graphql/suites/workflow/utils/create-manual-core-workflow-draft.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { findCommandMenuItems } from 'test/integration/metadata/suites/command-menu-item/utils/find-command-menu-items.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey, RecordShareAccessLevel } from 'twenty-shared/types';

import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const PRIVATE_WORKFLOW_REFUSAL = 'is private to another member';
const VIEW_ONLY_REFUSAL = 'is shared with the caller as view only';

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

const createActiveManualWorkflowSharedWithJony = async (
  accessLevel?: RecordShareAccessLevel,
): Promise<SharedWorkflow> => {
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
    accessLevel,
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
      ).rejects.toThrow('can only be deleted by its creator');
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
          PRIVATE_WORKFLOW_REFUSAL,
        );
        await expect(
          runCoreWorkflowVersion({
            coreWorkflowVersionId: workflow.coreWorkflowVersionId,
            token: granteeToken,
          }),
        ).rejects.toThrow(PRIVATE_WORKFLOW_REFUSAL);
        await expect(
          testWorkflowCodeStep({
            coreWorkflowVersionId: workflow.coreWorkflowVersionId,
            code: 'export const main = async () => ({});',
            token: granteeToken,
          }),
        ).rejects.toThrow(PRIVATE_WORKFLOW_REFUSAL);
      } finally {
        await setMetadataSharingEnabled(true);
      }
    });
  });

  describe('when the grantee can manage workflows but the share is view only', () => {
    let granteeToken: string;
    let granteeRoleId: string;
    let cleanupGrantee: () => Promise<void>;
    let workflow: SharedWorkflow;

    const renameAsGrantee = () =>
      updateCoreWorkflow({
        input: {
          coreWorkflowId: workflow.coreWorkflowId,
          name: `Renamed by grantee ${randomUUID()}`,
        },
        token: granteeToken,
      });

    beforeAll(async () => {
      ({
        token: granteeToken,
        roleId: granteeRoleId,
        cleanup: cleanupGrantee,
      } = await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      }));

      workflow = await createActiveManualWorkflowSharedWithJony(
        RecordShareAccessLevel.READ,
      );
    });

    afterAll(async () => {
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
      await cleanupGrantee();
    });

    it('does not let the grantee rename it', async () => {
      await expect(renameAsGrantee()).rejects.toThrow(VIEW_ONLY_REFUSAL);
    });

    it('does not let the grantee create a draft of it', async () => {
      await expect(
        createDraftFromCoreWorkflowVersion({
          coreWorkflowId: workflow.coreWorkflowId,
          coreWorkflowVersionIdToCopy: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).rejects.toThrow(VIEW_ONLY_REFUSAL);
    });

    it('does not let the grantee deactivate it', async () => {
      await expect(
        deactivateCoreWorkflowVersion({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).rejects.toThrow(VIEW_ONLY_REFUSAL);
    });

    it('lets the grantee run it', async () => {
      await expect(
        runCoreWorkflowVersion({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).resolves.toEqual(expect.any(String));
    });

    it('lets the grantee edit it once a role they hold is given edit access', async () => {
      await shareWorkflow({
        coreWorkflowId: workflow.coreWorkflowId,
        roleId: granteeRoleId,
        accessLevel: RecordShareAccessLevel.READ_WRITE,
      });

      try {
        await expect(renameAsGrantee()).resolves.toBeDefined();
      } finally {
        await unshareWorkflow({
          coreWorkflowId: workflow.coreWorkflowId,
          roleId: granteeRoleId,
        });
      }
    });
  });

  describe('when the grantee cannot manage workflows', () => {
    let granteeToken: string;
    let cleanupGrantee: () => Promise<void>;
    let workflow: SharedWorkflow;

    beforeAll(async () => {
      ({ token: granteeToken, cleanup: cleanupGrantee } =
        await arrangeMemberWithPermissionFlags({ permissionFlagKeys: [] }));

      workflow = await createActiveManualWorkflowSharedWithJony();
    });

    afterAll(async () => {
      await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
      await cleanupGrantee();
    });

    it('lists its manual trigger in the grantee command menu, like a workflow that is not private', async () => {
      expect(
        await listCommandMenuCoreWorkflowVersionIds(granteeToken),
      ).toContain(workflow.coreWorkflowVersionId);
    });

    it('does not let the grantee run it', async () => {
      await expect(
        runCoreWorkflowVersion({
          coreWorkflowVersionId: workflow.coreWorkflowVersionId,
          token: granteeToken,
        }),
      ).rejects.toThrow(PermissionsExceptionMessage.PERMISSION_DENIED);
    });
  });
});
