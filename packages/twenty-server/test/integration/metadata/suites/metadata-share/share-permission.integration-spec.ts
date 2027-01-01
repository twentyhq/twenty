/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';
import { upsertPermissionFlags } from 'test/integration/metadata/suites/role-permission-flag/utils/upsert-permission-flags.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const WORKFLOW_FLAGS_WITHOUT_SHARE = [
  ItemPermissionFlag.WORKFLOW_READ,
  ItemPermissionFlag.WORKFLOW_CREATE,
  ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE,
  ItemPermissionFlag.WORKFLOW_DELETE,
];

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

describe('Permission to share', () => {
  let token: string;
  let roleId: string;
  let coreWorkflowId: string;
  let cleanupMember: () => Promise<void>;

  const setRolePermissionFlags = (permissionFlagKeys: TwentyPermissionFlag[]) =>
    upsertPermissionFlags({
      input: { roleId, permissionFlagKeys },
      expectToFail: false,
    });

  const shareWithPhil = () =>
    shareWorkflow({
      coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
      token,
    });

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);
    ({
      token,
      roleId,
      cleanup: cleanupMember,
    } = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: WORKFLOW_FLAGS_WITHOUT_SHARE,
    }));
    ({ coreWorkflowId } = await createCoreWorkflow({
      name: `Share permission ${randomUUID()}`,
      token,
    }));
  });

  afterAll(async () => {
    await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId], token });
    await cleanupMember();
    await setMetadataSharingEnabled(false);
  });

  it('refuses a creator whose role cannot share', async () => {
    await setRolePermissionFlags(WORKFLOW_FLAGS_WITHOUT_SHARE);

    const response = await shareWithPhil();

    expect(response.body.errors?.[0]?.extensions?.code).toBe(
      ErrorCode.FORBIDDEN,
    );
  });

  it.each([
    [
      'the share action',
      [...WORKFLOW_FLAGS_WITHOUT_SHARE, ItemPermissionFlag.WORKFLOW_SHARE],
    ],
    ['the whole Workflows permission', [PermissionFlagType.WORKFLOWS]],
  ])('lets a creator share with %s', async (_, permissionFlagKeys) => {
    await setRolePermissionFlags(permissionFlagKeys);

    const response = await shareWithPhil();

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.setMetadataShare.shares).toHaveLength(1);
  });

  it('keeps existing shares and lets the creator remove them once the role cannot share', async () => {
    await setRolePermissionFlags([PermissionFlagType.WORKFLOWS]);
    await shareWithPhil();
    await setRolePermissionFlags(WORKFLOW_FLAGS_WITHOUT_SHARE);

    const sharing = await findWorkflowSharing({ coreWorkflowId, token });

    expect(sharing.body.data.metadataSharing.shares).toHaveLength(1);

    const response = await unshareWorkflow({
      coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
      token,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.removeMetadataShare.shares).toEqual([]);
  });
});
