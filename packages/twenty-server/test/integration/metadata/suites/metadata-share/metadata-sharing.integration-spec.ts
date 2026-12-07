/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import {
  createCoreWorkflow,
  deleteCoreWorkflows,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { updateCoreWorkflowIsPrivate } from 'test/integration/graphql/suites/workflow/utils/update-core-workflow-is-private.util';
import { findWorkflowSharing } from 'test/integration/metadata/suites/metadata-share/utils/find-workflow-sharing.util';
import { shareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow-with-member.util';
import { unshareWorkflowWithMember } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow-with-member.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { FeatureFlagKey } from 'twenty-shared/types';

import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const JONY_SHARE = {
  sharedWithUserWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
};

const setMetadataSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

const createWorkflow = async ({ isPrivate }: { isPrivate: boolean }) => {
  const { coreWorkflowId } = await createCoreWorkflow({
    name: `Metadata sharing ${randomUUID()}`,
  });

  if (isPrivate) {
    await updateCoreWorkflowIsPrivate({
      input: { coreWorkflowId, isPrivate: true },
      expectToFail: false,
    });
  }

  return coreWorkflowId;
};

describe('Metadata sharing', () => {
  let privateWorkflowId: string;
  let sharedWorkflowId: string;

  beforeAll(async () => {
    await setMetadataSharingEnabled(true);
    privateWorkflowId = await createWorkflow({ isPrivate: true });
    sharedWorkflowId = await createWorkflow({ isPrivate: false });
  });

  afterEach(async () => {
    await unshareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });
  });

  afterAll(async () => {
    await deleteCoreWorkflows({
      coreWorkflowIds: [privateWorkflowId, sharedWorkflowId],
    });
    await setMetadataSharingEnabled(false);
  });

  it('lets the creator share a private workflow with a member once', async () => {
    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const response = await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.setMetadataShare.shares).toEqual([JONY_SHARE]);

    const sharing = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
    });

    expect(sharing.body.errors).toBeUndefined();
    expect(sharing.body.data.metadataSharing.shares).toEqual([JONY_SHARE]);
  });

  it('lets the creator remove a share', async () => {
    await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    const response = await unshareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.removeMetadataShare.shares).toEqual([]);
  });

  it.each([
    {
      operation: 'list the shares of',
      request: () =>
        findWorkflowSharing({
          coreWorkflowId: privateWorkflowId,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
    {
      operation: 'share',
      request: () =>
        shareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
    {
      operation: 'unshare',
      request: () =>
        unshareWorkflowWithMember({
          coreWorkflowId: privateWorkflowId,
          userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        }),
    },
  ])(
    'answers not found when a member who is not the creator tries to $operation the workflow',
    async ({ request }) => {
      await shareWorkflowWithMember({
        coreWorkflowId: privateWorkflowId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
      });

      const response = await request();

      expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
    },
  );

  it('answers not found for a workflow that does not exist', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: randomUUID(),
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('NOT_FOUND');
  });

  it('refuses to share a workflow that is not private', async () => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: sharedWorkflowId,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it.each([
    {
      recipient: 'the creator',
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
    },
    {
      recipient: 'a member of another workspace',
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE_ACME,
    },
  ])('refuses to share with $recipient', async ({ userWorkspaceId }) => {
    const response = await shareWorkflowWithMember({
      coreWorkflowId: privateWorkflowId,
      userWorkspaceId,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('refuses API keys', async () => {
    const response = await findWorkflowSharing({
      coreWorkflowId: privateWorkflowId,
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });

  it('is unavailable while the flag is off', async () => {
    await setMetadataSharingEnabled(false);

    try {
      const response = await findWorkflowSharing({
        coreWorkflowId: privateWorkflowId,
      });

      expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    } finally {
      await setMetadataSharingEnabled(true);
    }
  });
});
