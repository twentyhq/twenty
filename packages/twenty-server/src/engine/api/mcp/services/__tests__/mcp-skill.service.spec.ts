import { Test } from '@nestjs/testing';

import { ResourceNotFoundError } from '@modelcontextprotocol/server';

import { McpSkillService } from 'src/engine/api/mcp/services/mcp-skill.service';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';

const WORKSPACE_ID = 'workspace-id';
const SKILL_URI = 'skill://deal-review/SKILL.md';

type SkillFixture = Pick<
  FlatSkill,
  'id' | 'name' | 'label' | 'description' | 'content'
>;

const buildSkill = (overrides: Partial<SkillFixture> = {}): SkillFixture => ({
  id: 'skill-id',
  name: 'deal-review',
  label: 'Deal Review',
  description: 'Use when reviewing an opportunity',
  content: '# Deal Review',
  ...overrides,
});

describe('McpSkillService', () => {
  let mcpSkillService: McpSkillService;
  let skills: SkillFixture[];
  let findAllFlatSkills: jest.Mock;
  let findFlatSkillsByNames: jest.Mock;

  beforeEach(async () => {
    skills = [buildSkill()];
    findAllFlatSkills = jest.fn(async () => skills);
    findFlatSkillsByNames = jest.fn(async (names: string[]) =>
      skills.filter((skill) => names.includes(skill.name)),
    );

    const module = await Test.createTestingModule({
      providers: [
        McpSkillService,
        {
          provide: SkillService,
          useValue: { findAllFlatSkills, findFlatSkillsByNames },
        },
      ],
    }).compile();

    mcpSkillService = module.get(McpSkillService);
  });

  it('should list each skill as one SKILL.md with its digest and size', async () => {
    const [skill] = await mcpSkillService.listSkills(WORKSPACE_ID);

    expect(findAllFlatSkills).toHaveBeenCalledTimes(1);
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
    skills = [
      buildSkill(),
      buildSkill({ id: 'other-skill-id', name: 'Deal Review' }),
    ];

    const listedSkills = await mcpSkillService.listSkills(WORKSPACE_ID);

    expect(listedSkills.map((skill) => skill.uri)).toEqual([SKILL_URI]);
  });

  it('should find a skill by the URI of its SKILL.md, publishing only that skill', async () => {
    expect(
      await mcpSkillService.findSkill({
        uri: SKILL_URI,
        workspaceId: WORKSPACE_ID,
      }),
    ).toMatchObject({ uri: SKILL_URI });
    expect(findFlatSkillsByNames).toHaveBeenCalledTimes(1);
    expect(findFlatSkillsByNames).toHaveBeenCalledWith(
      ['deal-review'],
      WORKSPACE_ID,
    );
    expect(findAllFlatSkills).not.toHaveBeenCalled();
  });

  it('should find no skill for an unknown name or a URI that is not a SKILL.md', async () => {
    expect(
      await mcpSkillService.findSkill({
        uri: 'skill://unknown/SKILL.md',
        workspaceId: WORKSPACE_ID,
      }),
    ).toBeUndefined();
    expect(
      await mcpSkillService.findSkill({
        uri: 'skill://deal-review/references/GUIDE.md',
        workspaceId: WORKSPACE_ID,
      }),
    ).toBeUndefined();
    expect(findFlatSkillsByNames).toHaveBeenCalledTimes(1);
    expect(findFlatSkillsByNames).toHaveBeenCalledWith(
      ['unknown'],
      WORKSPACE_ID,
    );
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
