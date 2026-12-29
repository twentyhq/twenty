/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import {
  createMemberCoreWorkflow,
  type MemberCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/create-member-core-workflow.util';
import { findCoreWorkflowById } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-by-id.util';
import { findCoreWorkflowVersionById } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-version-by-id.util';
import { findCoreWorkflowVersionsByCoreWorkflowId } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-versions-by-core-workflow-id.util';
import { findCoreWorkflowVersionsByWorkspaceWorkflowId } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-versions-by-workspace-workflow-id.util';
import { findCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/find-core-workflows.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';
import { unshareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow-with-member.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

describe('Reading a private workflow shared with a member', () => {
  let granteeToken: string;
  let cleanupGrantee: () => Promise<void>;
  let workflow: MemberCoreWorkflow;

  const findWorkflowAsGrantee = () =>
    findCoreWorkflowById({
      input: { coreWorkflowId: workflow.coreWorkflowId },
      token: granteeToken,
    });

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);

    ({ token: granteeToken, cleanup: cleanupGrantee } =
      await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
      }));

    workflow = await createMemberCoreWorkflow({
      name: `Shared workflow read ${randomUUID()}`,
      isPrivate: true,
    });

    await shareWorkflowWithMember({
      coreWorkflowId: workflow.coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    await cleanupGrantee();
    await setMetadataSharingEnabled(false);
  });

  it('lets the grantee find it by id and in the workflow list', async () => {
    const { data: byId } = await findWorkflowAsGrantee();
    const { data: list } = await findCoreWorkflows({
      input: {},
      token: granteeToken,
    });

    expect(byId.coreWorkflowById?.id).toBe(workflow.coreWorkflowId);
    expect(list.coreWorkflows.edges.map(({ node }) => node.id)).toContain(
      workflow.coreWorkflowId,
    );
  });

  it('lets the grantee read its versions', async () => {
    const { data: versionById } = await findCoreWorkflowVersionById({
      input: { coreWorkflowVersionId: workflow.coreWorkflowVersionId },
      token: granteeToken,
    });
    const { data: versionsByCoreWorkflowId } =
      await findCoreWorkflowVersionsByCoreWorkflowId({
        input: { coreWorkflowId: workflow.coreWorkflowId },
        token: granteeToken,
      });
    const { data: versionsByWorkspaceWorkflowId } =
      await findCoreWorkflowVersionsByWorkspaceWorkflowId({
        input: { workspaceWorkflowId: workflow.workspaceWorkflowId },
        token: granteeToken,
      });

    expect(versionById.coreWorkflowVersionById?.id).toBe(
      workflow.coreWorkflowVersionId,
    );
    expect(
      versionsByCoreWorkflowId.coreWorkflowVersionsByCoreWorkflowId.map(
        ({ id }) => id,
      ),
    ).toContain(workflow.coreWorkflowVersionId);
    expect(
      versionsByWorkspaceWorkflowId.coreWorkflowVersions.map(({ id }) => id),
    ).toContain(workflow.coreWorkflowVersionId);
  });

  it('does not let the grantee change it', async () => {
    const { errors } = await updateCoreWorkflowIsPrivate({
      input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate: false },
      expectToFail: true,
      token: granteeToken,
    });

    expect(errors).toBeDefined();
  });

  it('hides it from the grantee while the flag is off', async () => {
    await setMetadataSharingEnabled(false);

    try {
      const { data } = await findWorkflowAsGrantee();

      expect(data.coreWorkflowById).toBeNull();
    } finally {
      await setMetadataSharingEnabled(true);
    }
  });

  it('hides it from the grantee once unshared', async () => {
    await unshareWorkflowWithMember({
      coreWorkflowId: workflow.coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const { data } = await findWorkflowAsGrantee();

    expect(data.coreWorkflowById).toBeNull();
  });
});

describe('Reading a private workflow shared with a role', () => {
  let granteeToken: string;
  let granteeRoleId: string;
  let cleanupGrantee: () => Promise<void>;
  let workflow: MemberCoreWorkflow;

  const findWorkflowAsGrantee = () =>
    findCoreWorkflowById({
      input: { coreWorkflowId: workflow.coreWorkflowId },
      token: granteeToken,
    });

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);

    ({
      token: granteeToken,
      roleId: granteeRoleId,
      cleanup: cleanupGrantee,
    } = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.WORKFLOWS],
    }));

    workflow = await createMemberCoreWorkflow({
      name: `Role shared workflow read ${randomUUID()}`,
      isPrivate: true,
    });

    await shareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      roleId: granteeRoleId,
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    await cleanupGrantee();
    await setMetadataSharingEnabled(false);
  });

  it('lets a member holding the role find it by id and in the workflow list', async () => {
    const { data: byId } = await findWorkflowAsGrantee();
    const { data: list } = await findCoreWorkflows({
      input: {},
      token: granteeToken,
    });

    expect(byId.coreWorkflowById?.id).toBe(workflow.coreWorkflowId);
    expect(list.coreWorkflows.edges.map(({ node }) => node.id)).toContain(
      workflow.coreWorkflowId,
    );
  });

  it('hides it from members holding the role once unshared', async () => {
    await unshareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      roleId: granteeRoleId,
    });

    const { data } = await findWorkflowAsGrantee();

    expect(data.coreWorkflowById).toBeNull();
  });
});
