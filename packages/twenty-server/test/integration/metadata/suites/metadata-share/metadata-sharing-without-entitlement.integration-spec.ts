/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { deleteCoreWorkflows } from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import {
  createMemberCoreWorkflow,
  type MemberCoreWorkflow,
} from 'test/integration/graphql/suites/workflow/utils/create-member-core-workflow.util';
import { findCoreWorkflowById } from 'test/integration/graphql/suites/workflow/utils/find-core-workflow-by-id.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

describe('Metadata sharing without the sharing entitlement', () => {
  let granteeToken: string;
  let granteeRoleId: string;
  let cleanupGrantee: () => Promise<void>;
  let workflow: MemberCoreWorkflow;

  const findAccessLevels = async () => {
    const response = await findWorkflowSharing({
      coreWorkflowId: workflow.coreWorkflowId,
    });

    return response.body.data.metadataSharing.shares.map(
      ({ accessLevel }: { accessLevel: MetadataShareAccessLevel }) =>
        accessLevel,
    );
  };

  const findWorkflowAsGrantee = async () => {
    const { data } = await findCoreWorkflowById({
      input: { coreWorkflowId: workflow.coreWorkflowId },
      token: granteeToken,
    });

    return data.coreWorkflowById;
  };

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
      name: `Shared before downgrade ${randomUUID()}`,
      isPrivate: true,
    });

    await shareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      accessLevel: MetadataShareAccessLevel.VIEWER,
    });

    jest
      .spyOn(
        getAppProviderByClassName<BillingSubscriptionService>(
          'BillingSubscriptionService',
        ),
        'getWorkspaceEntitlementValue',
      )
      .mockImplementation(
        async (_workspaceId, key) =>
          key !== BillingEntitlementKey.RECORD_SHARING,
      );
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await deleteCoreWorkflows({ coreWorkflowIds: [workflow.coreWorkflowId] });
    await cleanupGrantee();
    await setMetadataSharingEnabled(false);
  });

  it('refuses a new share', async () => {
    const response = await shareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      roleId: granteeRoleId,
    });

    expect(response.body.errors?.[0]?.extensions).toMatchObject({
      code: 'FORBIDDEN',
      userFriendlyMessage: 'Sharing requires the Organization plan.',
    });
    expect(await findAccessLevels()).toEqual([MetadataShareAccessLevel.VIEWER]);
  });

  it('refuses to raise the level of an existing share', async () => {
    const response = await shareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      accessLevel: MetadataShareAccessLevel.EDITOR,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    expect(await findAccessLevels()).toEqual([MetadataShareAccessLevel.VIEWER]);
  });

  it('still lets a member make a workflow private or public', async () => {
    for (const isPrivate of [false, true]) {
      const { data, errors } = await updateCoreWorkflowIsPrivate({
        input: { coreWorkflowId: workflow.coreWorkflowId, isPrivate },
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
      expect(data.updateCoreWorkflow.isPrivate).toBe(isPrivate);
    }
  });

  it('keeps an existing share working until its creator removes it', async () => {
    expect((await findWorkflowAsGrantee())?.id).toBe(workflow.coreWorkflowId);

    const response = await unshareWorkflow({
      coreWorkflowId: workflow.coreWorkflowId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.removeMetadataShare.shares).toEqual([]);
    expect(await findWorkflowAsGrantee()).toBeNull();
  });
});
