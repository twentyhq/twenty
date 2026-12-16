import { randomUUID } from 'node:crypto';

import { isDefined } from 'twenty-shared/utils';

import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { SystemPermissionFlag } from 'twenty-shared/constants';

type SkillResult = {
  id: string;
  name: string;
  label: string;
  description: string | null;
  isActive: boolean;
  content?: string;
};

type ListedSkills = { skills: SkillResult[] };

const listSkills = async ({
  toolArguments = {},
  token = API_KEY_ACCESS_TOKEN,
}: {
  toolArguments?: Record<string, unknown>;
  token?: string;
} = {}): Promise<SkillResult[]> => {
  const result = await callMcpTool({
    toolName: 'list_skills',
    toolArguments,
    token,
  });

  expect(result.isError).toBe(false);

  return (JSON.parse(result.content[0].text) as ListedSkills).skills;
};

describe('MCP skill tools (integration)', () => {
  const skillName = `mcp-skill-${randomUUID().slice(0, 8)}`;
  let skillId: string | undefined;
  let application: ApplicationWithVariable;
  let applicationToken: string;

  beforeAll(async () => {
    application = await setupApplicationWithVariable({
      name: 'Skill Tools Probe',
      variableKey: 'SKILL_TOOLS_PROBE',
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag.AI,
        SystemPermissionFlag.AI_SETTINGS,
      ],
    });

    applicationToken = (
      await generateAppleAdminApplicationTokenPair({
        applicationId: application.id,
      })
    ).applicationAccessToken.token;
  });

  afterAll(async () => {
    if (isDefined(skillId)) {
      await executeToolThroughMcp({
        toolName: 'delete_skill',
        toolArguments: { id: skillId },
      });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
  });

  it('should create a skill and read it back as Markdown', async () => {
    const created = await executeToolThroughMcp<SkillResult>({
      toolName: 'create_skill',
      toolArguments: {
        name: skillName,
        label: 'Renewal playbook',
        description: 'Load before preparing a renewal',
        content: '# Renewals\n\nCall the champion first.',
      },
    });

    expect(created.success).toBe(true);
    skillId = created.result?.id;
    jestExpectToBeDefined(skillId);

    const fetched = await executeToolThroughMcp<SkillResult>({
      toolName: 'get_skill',
      toolArguments: { id: skillId },
    });

    expect(fetched.result).toMatchObject({
      id: skillId,
      name: skillName,
      isActive: true,
    });
    expect(fetched.result?.content).toContain('Call the champion first.');
  });

  it('should not let another application read, change or delete the skill', async () => {
    for (const [toolName, toolArguments] of [
      ['get_skill', { id: skillId }],
      ['update_skill', { id: skillId, label: 'Hijacked' }],
      ['delete_skill', { id: skillId }],
    ] as const) {
      const output = await executeToolThroughMcp({
        toolName,
        toolArguments,
        token: applicationToken,
      });

      expect(output.success).toBe(false);
    }

    const fetched = await executeToolThroughMcp<SkillResult>({
      toolName: 'get_skill',
      toolArguments: { id: skillId },
    });

    expect(fetched.result?.label).toBe('Renewal playbook');
  });

  it('should keep a deactivated skill findable with includeInactive', async () => {
    const updated = await executeToolThroughMcp<SkillResult>({
      toolName: 'update_skill',
      toolArguments: { id: skillId, isActive: false },
    });

    expect(updated.result?.isActive).toBe(false);
    expect((await listSkills()).map(({ id }) => id)).not.toContain(skillId);
    expect(
      await listSkills({ toolArguments: { includeInactive: true } }),
    ).toContainEqual(expect.objectContaining({ id: skillId, isActive: false }));
    expect(
      (
        await listSkills({
          toolArguments: { includeInactive: true },
          token: applicationToken,
        })
      ).map(({ id }) => id),
    ).not.toContain(skillId);
  });

  it('should delete the skill', async () => {
    const deleted = await executeToolThroughMcp({
      toolName: 'delete_skill',
      toolArguments: { id: skillId },
    });

    expect(deleted.success).toBe(true);
    skillId = undefined;
  });
});
