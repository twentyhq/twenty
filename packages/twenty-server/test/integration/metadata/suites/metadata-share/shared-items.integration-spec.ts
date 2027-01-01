/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { findSharedItems } from 'test/integration/metadata/suites/metadata-share/utils/find-shared-items.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey, RecordSharePrincipalType } from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const createPrivateWorkflow = async (name: string) => {
  const { coreWorkflowId } = await createCoreWorkflow({ name });

  await updateCoreWorkflowIsPrivate({
    input: { coreWorkflowId, isPrivate: true },
    expectToFail: false,
  });

  return coreWorkflowId;
};

describe('Shared items', () => {
  const memberWorkflowName = `Shared with Jony ${randomUUID()}`;
  const roleWorkflowName = `Shared with a role ${randomUUID()}`;
  let memberWorkflowId: string;
  let roleWorkflowId: string;
  let jonyRoleId: string;

  const buildMemberItem = () => ({
    metadataName: 'WORKFLOW',
    metadataId: memberWorkflowId,
    label: memberWorkflowName,
    ownerWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
    principalId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    accessLevel: MetadataShareAccessLevel.EDITOR,
  });

  const buildRoleItem = () => ({
    metadataName: 'WORKFLOW',
    metadataId: roleWorkflowId,
    label: roleWorkflowName,
    ownerWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    principalType: RecordSharePrincipalType.ROLE,
    principalId: jonyRoleId,
    accessLevel: MetadataShareAccessLevel.VIEWER,
  });

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: true,
      expectToFail: false,
    });

    jonyRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    memberWorkflowId = await createPrivateWorkflow(memberWorkflowName);
    roleWorkflowId = await createPrivateWorkflow(roleWorkflowName);

    await shareWorkflow({
      coreWorkflowId: memberWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });
    await shareWorkflow({
      coreWorkflowId: roleWorkflowId,
      roleId: jonyRoleId,
      accessLevel: MetadataShareAccessLevel.VIEWER,
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({
      coreWorkflowIds: [memberWorkflowId, roleWorkflowId],
    });
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  it('lists only what is shared with a role', async () => {
    const response = await findSharedItems({ roleId: jonyRoleId });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sharedItems).toEqual([buildRoleItem()]);
  });

  it('lists what is shared with a member directly and through their role', async () => {
    const response = await findSharedItems({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sharedItems).toHaveLength(2);
    expect(response.body.data.sharedItems).toEqual(
      expect.arrayContaining([buildMemberItem(), buildRoleItem()]),
    );
  });

  it('refuses a member who cannot manage roles', async () => {
    const response = await findSharedItems({
      roleId: jonyRoleId,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(response.body.data).toBeNull();
    expect(response.body.errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
  });
});
