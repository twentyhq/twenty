import { Test } from '@nestjs/testing';

import { ResourceNotFoundError } from '@modelcontextprotocol/server';

import { McpSkillService } from 'src/engine/api/mcp/services/mcp-skill.service';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';

const WORKSPACE_ID = 'workspace-id';
const SKILL_URI = 'skill://deal-review/SKILL.md';

const buildFlatSkill = (overrides: Partial<FlatSkill> = {}): FlatSkill =>
  ({
    id: 'skill-id',
    name: 'deal-review',
    label: 'Deal Review',
    description: 'Use when reviewing an opportunity',
    content: '# Deal Review',
    ...overrides,
  }) as FlatSkill;

describe('McpSkillService', () => {
  let mcpSkillService: McpSkillService;
  let findAllFlatSkills: jest.Mock;

  beforeEach(async () => {
    findAllFlatSkills = jest.fn().mockResolvedValue([buildFlatSkill()]);

    const module = await Test.createTestingModule({
      providers: [
        McpSkillService,
        { provide: SkillService, useValue: { findAllFlatSkills } },
      ],
    }).compile();

    mcpSkillService = module.get(McpSkillService);
  });

  it('should list each skill as one SKILL.md with its digest and size', async () => {
    const [skill] = await mcpSkillService.listSkills(WORKSPACE_ID);

    expect(findAllFlatSkills).toHaveBeenCalledWith(WORKSPACE_ID);
    expect(skill).toEqual({
      uri: SKILL_URI,
      frontmatter: {
        name: 'deal-review',
        description: 'Use when reviewing an opportunity',
      },
      resources: [
        {
          uri: SKILL_URI,
          digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
          size: expect.any(Number),
        },
      ],
    });
  });

  it('should leave out a skill whose name the extension does not accept', async () => {
    findAllFlatSkills.mockResolvedValue([
      buildFlatSkill(),
      buildFlatSkill({ id: 'other-skill-id', name: 'Deal Review' }),
    ]);

    const skills = await mcpSkillService.listSkills(WORKSPACE_ID);

    expect(skills.map((skill) => skill.uri)).toEqual([SKILL_URI]);
  });

  it('should find a skill by the URI of its SKILL.md', async () => {
    expect(
      await mcpSkillService.findSkill({
        uri: SKILL_URI,
        workspaceId: WORKSPACE_ID,
      }),
    ).toMatchObject({ uri: SKILL_URI });
    expect(
      await mcpSkillService.findSkill({
        uri: 'skill://unknown/SKILL.md',
        workspaceId: WORKSPACE_ID,
      }),
    ).toBeUndefined();
  });

  it('should list each SKILL.md as a resource', async () => {
    expect(await mcpSkillService.listSkillResources(WORKSPACE_ID)).toEqual([
      {
        uri: SKILL_URI,
        name: 'deal-review',
        description: 'Use when reviewing an opportunity',
        mimeType: 'text/markdown',
        size: expect.any(Number),
      },
    ]);
  });

  it('should read the SKILL.md whose bytes match the listed size', async () => {
    const [skill] = await mcpSkillService.listSkills(WORKSPACE_ID);

    const result = await mcpSkillService.readSkillFile({
      uri: SKILL_URI,
      workspaceId: WORKSPACE_ID,
    });

    const [content] = result.contents;

    expect(content).toMatchObject({
      uri: SKILL_URI,
      mimeType: 'text/markdown',
    });
    expect('text' in content && content.text).toContain('# Deal Review');
    expect(Buffer.byteLength('text' in content ? content.text : '')).toBe(
      Array.isArray(skill.resources) ? skill.resources[0].size : -1,
    );
  });

  it('should refuse to read a skill it does not serve', async () => {
    await expect(
      mcpSkillService.readSkillFile({
        uri: 'skill://unknown/SKILL.md',
        workspaceId: WORKSPACE_ID,
      }),
    ).rejects.toBeInstanceOf(ResourceNotFoundError);
  });
});
