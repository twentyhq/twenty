/* @license Enterprise */

import { randomUUID } from 'node:crypto';

import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { runAgentQueryFactory } from 'test/integration/graphql/suites/user-session/utils/run-agent-query-factory.util';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { findAgents } from 'test/integration/metadata/suites/agent/utils/find-agents.util';
import { findOneAgent } from 'test/integration/metadata/suites/agent/utils/find-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { setMetadataShare } from 'test/integration/metadata/suites/metadata-share/utils/set-metadata-share.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type TestAgent = { id: string; universalIdentifier: string };

const CALLER_PERMISSIONS_FIELDS =
  'id callerPermissions { canUpdate canDelete canRun canShare }';

const createAgent = async ({
  isPrivate,
}: {
  isPrivate: boolean;
}): Promise<TestAgent> => {
  const { data } = await createOneAgent({
    expectToFail: false,
    input: {
      label: `Shared agent ${randomUUID()}`,
      prompt: 'Reply with one word',
      modelId: TEST_AI_MODEL_ID,
      responseFormat: { type: 'text' as const },
      isPrivate,
    },
    gqlFields: 'id universalIdentifier',
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

  return data.createOneAgent;
};

const deleteAgent = ({ id }: Pick<TestAgent, 'id'>) =>
  deleteOneAgent({
    expectToFail: false,
    input: { id },
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

const shareWithJony = ({
  agentId,
  accessLevel,
}: {
  agentId: string;
  accessLevel: MetadataShareAccessLevel;
}) =>
  setMetadataShare({
    metadataName: 'AGENT',
    metadataId: agentId,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    accessLevel,
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

const runAgentErrorCode = async ({
  agentUniversalIdentifier,
  token,
}: {
  agentUniversalIdentifier: string;
  token: string;
}): Promise<string | undefined> => {
  const response = await makeMetadataApiRequest(
    runAgentQueryFactory({
      agentUniversalIdentifier,
      prompt: 'Hello',
    }),
    token,
  );

  return response.body.errors?.[0]?.extensions?.code;
};

const listAgentIds = async (token: string) => {
  const { data } = await findAgents({
    input: undefined,
    gqlFields: 'id',
    expectToFail: false,
    token,
  });

  return data.findManyAgents.map(({ id }) => id);
};

const findCallerPermissions = async ({
  agentId,
  token,
}: {
  agentId: string;
  token: string;
}) => {
  const { data } = await findOneAgent({
    expectToFail: false,
    input: { id: agentId },
    gqlFields: CALLER_PERMISSIONS_FIELDS,
    token,
  });

  return data.findOneAgent;
};

const updateErrorCode = async ({
  agentId,
  token,
  change = { label: `Renamed ${randomUUID()}` },
}: {
  agentId: string;
  token: string;
  change?: { label?: string; isPrivate?: boolean };
}) => {
  const { errors } = await updateOneAgent({
    input: { id: agentId, ...change },
    gqlFields: 'id',
    expectToFail: null,
    token,
  });

  return errors?.[0]?.extensions?.code;
};

describe('Sharing a private agent with a member', () => {
  let agent: TestAgent;
  let otherPrivateAgent: TestAgent;
  let publicAgent: TestAgent;

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: true,
      expectToFail: false,
    });

    agent = await createAgent({ isPrivate: true });
    otherPrivateAgent = await createAgent({ isPrivate: true });
    publicAgent = await createAgent({ isPrivate: false });
  });

  afterAll(async () => {
    for (const createdAgent of [agent, otherPrivateAgent, publicAgent]) {
      await deleteAgent(createdAgent);
    }

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  describe('when their role gives no access to agents', () => {
    let granteeToken: string;
    let cleanupGrantee: () => Promise<void>;

    beforeAll(async () => {
      ({ token: granteeToken, cleanup: cleanupGrantee } =
        await arrangeMemberWithPermissionFlags({
          permissionFlagKeys: [],
          canAccessAllApplications: true,
        }));
    });

    afterAll(async () => {
      await cleanupGrantee();
    });

    it('lets a viewer open it, not run or edit it', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.VIEWER,
      });

      expect(
        await findCallerPermissions({ agentId: agent.id, token: granteeToken }),
      ).toEqual({
        id: agent.id,
        callerPermissions: {
          canUpdate: false,
          canDelete: false,
          canRun: false,
          canShare: false,
        },
      });
      expect(
        await runAgentErrorCode({
          agentUniversalIdentifier: agent.universalIdentifier,
          token: granteeToken,
        }),
      ).toBe(ErrorCode.FORBIDDEN);
      expect(
        await updateErrorCode({ agentId: agent.id, token: granteeToken }),
      ).toBe(ErrorCode.FORBIDDEN);
    });

    it('lists the shared agent only', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.VIEWER,
      });

      expect(await listAgentIds(granteeToken)).toEqual([agent.id]);
    });

    it('lets a runner run it, not edit it', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.RUNNER,
      });

      expect(
        await runAgentErrorCode({
          agentUniversalIdentifier: agent.universalIdentifier,
          token: granteeToken,
        }),
      ).toBeUndefined();
      expect(
        await updateErrorCode({ agentId: agent.id, token: granteeToken }),
      ).toBe(ErrorCode.FORBIDDEN);
    });

    it('lets an editor edit it, not make it public or delete it', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.EDITOR,
      });

      expect(
        await updateErrorCode({ agentId: agent.id, token: granteeToken }),
      ).toBeUndefined();
      expect(
        await updateErrorCode({
          agentId: agent.id,
          token: granteeToken,
          change: { isPrivate: false },
        }),
      ).toBe(ErrorCode.FORBIDDEN);

      const { errors } = await deleteOneAgent({
        expectToFail: true,
        input: { id: agent.id },
        token: granteeToken,
      });

      expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('does not open other agents', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.EDITOR,
      });

      expect(
        await updateErrorCode({ agentId: publicAgent.id, token: granteeToken }),
      ).toBe(ErrorCode.FORBIDDEN);
      expect(
        await runAgentErrorCode({
          agentUniversalIdentifier: publicAgent.universalIdentifier,
          token: granteeToken,
        }),
      ).toBe(ErrorCode.FORBIDDEN);
      expect(
        await updateErrorCode({
          agentId: otherPrivateAgent.id,
          token: granteeToken,
        }),
      ).toBe(ErrorCode.NOT_FOUND);
    });
  });

  describe('when their role can manage agents', () => {
    let granteeToken: string;
    let cleanupGrantee: () => Promise<void>;

    beforeAll(async () => {
      ({ token: granteeToken, cleanup: cleanupGrantee } =
        await arrangeMemberWithPermissionFlags({
          permissionFlagKeys: [
            PermissionFlagType.AI,
            PermissionFlagType.AI_SETTINGS,
          ],
          canAccessAllApplications: true,
        }));
    });

    afterAll(async () => {
      await cleanupGrantee();
    });

    it('does not let them run a private agent that is not shared with them', async () => {
      expect(
        await runAgentErrorCode({
          agentUniversalIdentifier: otherPrivateAgent.universalIdentifier,
          token: granteeToken,
        }),
      ).toBe(ErrorCode.NOT_FOUND);
    });

    it('does not let them delete the shared agent', async () => {
      await shareWithJony({
        agentId: agent.id,
        accessLevel: MetadataShareAccessLevel.EDITOR,
      });

      const { errors } = await deleteOneAgent({
        expectToFail: true,
        input: { id: agent.id },
        token: granteeToken,
      });

      expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
    });
  });
});
