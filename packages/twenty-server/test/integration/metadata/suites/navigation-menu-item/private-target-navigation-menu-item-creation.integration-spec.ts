/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { unshareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow-with-member.util';
import { createNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/create-navigation-menu-item.util';
import { deleteNavigationMenuItem } from 'test/integration/metadata/suites/navigation-menu-item/utils/delete-navigation-menu-item.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import {
  FeatureFlagKey,
  NavigationMenuItemType,
  ViewType,
} from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const createNavigationMenuItemAsMember = ({
  expectToFail,
  ...input
}: {
  type: NavigationMenuItemType;
  viewId?: string;
  agentId?: string;
  workflowId?: string;
  expectToFail: boolean;
}) =>
  createNavigationMenuItem({
    input: { ...input, userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY },
    gqlFields: 'id',
    expectToFail,
    token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
  });

describe('navigation menu item creation on a private target (integration)', () => {
  let privateViewId: string;
  let privateAgentId: string;
  let privateWorkflowId: string;

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);

    const {
      data: { createView },
    } = await createOneView({
      input: {
        name: `Private view ${randomUUID()}`,
        objectMetadataId: await findObjectMetadataIdByName('opportunity'),
        icon: 'IconTable',
        type: ViewType.TABLE,
        isPrivate: true,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    privateViewId = createView.id;

    const {
      data: { createOneAgent: agent },
    } = await createOneAgent({
      input: {
        label: `Private agent ${randomUUID().slice(0, 8)}`,
        prompt: 'Private agent prompt',
        modelId: TEST_AI_MODEL_ID,
        responseFormat: { type: 'text' as const },
        isPrivate: true,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    privateAgentId = agent.id;

    ({ coreWorkflowId: privateWorkflowId } = await createCoreWorkflow({
      name: `Private workflow ${randomUUID()}`,
    }));

    await updateCoreWorkflowIsPrivate({
      input: { coreWorkflowId: privateWorkflowId, isPrivate: true },
      expectToFail: false,
    });
  });

  afterAll(async () => {
    await destroyOneView({ viewId: privateViewId, expectToFail: false });
    await deleteOneAgent({
      input: { id: privateAgentId },
      expectToFail: false,
    });
    await deleteCoreWorkflows({ coreWorkflowIds: [privateWorkflowId] });
    await setMetadataSharingEnabled(false);
  });

  it.each([
    {
      target: 'view',
      createItem: () =>
        createNavigationMenuItemAsMember({
          type: NavigationMenuItemType.VIEW,
          viewId: privateViewId,
          expectToFail: true,
        }),
    },
    {
      target: 'agent',
      createItem: () =>
        createNavigationMenuItemAsMember({
          type: NavigationMenuItemType.AGENT,
          agentId: privateAgentId,
          expectToFail: true,
        }),
    },
    {
      target: 'workflow',
      createItem: () =>
        createNavigationMenuItemAsMember({
          type: NavigationMenuItemType.WORKFLOW,
          workflowId: privateWorkflowId,
          expectToFail: true,
        }),
    },
  ])(
    "refuses a member's navigation menu item on another user's private $target",
    async ({ createItem }) => {
      const { errors } = await createItem();

      expect(errors?.[0]?.extensions?.code).toBe(
        ErrorCode.METADATA_VALIDATION_FAILED,
      );
    },
  );

  it.each([
    {
      principal: 'them',
      shareWithMember: async () => {
        const memberShare = {
          coreWorkflowId: privateWorkflowId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        };

        await shareWorkflowWithMember(memberShare);

        return () => unshareWorkflowWithMember(memberShare);
      },
    },
    {
      principal: 'their role',
      shareWithMember: async () => {
        const { roleId, cleanup } = await arrangeMemberWithPermissionFlags({
          permissionFlagKeys: [],
        });

        await shareWorkflow({
          coreWorkflowId: privateWorkflowId,
          roleId,
        });

        return cleanup;
      },
    },
  ])(
    'lets a member add a navigation menu item on a private workflow shared with $principal',
    async ({ shareWithMember }) => {
      const unshare = await shareWithMember();

      try {
        const { data, errors } = await createNavigationMenuItemAsMember({
          type: NavigationMenuItemType.WORKFLOW,
          workflowId: privateWorkflowId,
          expectToFail: false,
        });

        expect(errors).toBeUndefined();

        await deleteNavigationMenuItem({
          input: { id: data.createNavigationMenuItem.id },
          expectToFail: false,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        });
      } finally {
        await unshare();
      }
    },
  );
});
