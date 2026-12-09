import { CreateSkillTool } from 'src/engine/metadata-modules/skill/tools/create-skill.tool';
import { DeleteSkillTool } from 'src/engine/metadata-modules/skill/tools/delete-skill.tool';
import { GetSkillTool } from 'src/engine/metadata-modules/skill/tools/get-skill.tool';
import { UpdateSkillTool } from 'src/engine/metadata-modules/skill/tools/update-skill.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const SKILL_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';

const SKILL = {
  id: SKILL_ID,
  name: 'renewal-playbook',
  label: 'Renewal playbook',
  description: 'Load before preparing a renewal',
  content: '# Renewals',
  isActive: true,
};

const buildSkillService = () => ({
  create: jest.fn().mockResolvedValue(SKILL),
  update: jest.fn().mockResolvedValue({ ...SKILL, isActive: false }),
  delete: jest.fn().mockResolvedValue(SKILL),
  findById: jest.fn().mockResolvedValue(SKILL),
});

describe('skill tools', () => {
  it('creates a skill and returns it without its content', async () => {
    const skillService = buildSkillService();
    const tool = new CreateSkillTool(skillService as never);

    const result = await tool.execute({
      input: tool.inputSchema.parse({
        name: 'renewal-playbook',
        label: 'Renewal playbook',
        description: 'Load before preparing a renewal',
        content: '# Renewals',
      }),
      context: { workspaceId: WORKSPACE_ID },
    });

    expect(skillService.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'renewal-playbook' }),
      WORKSPACE_ID,
    );
    expect(result.result).toEqual({
      id: SKILL_ID,
      name: 'renewal-playbook',
      label: 'Renewal playbook',
      description: 'Load before preparing a renewal',
      isActive: true,
    });
  });

  it('rejects a skill name load_skills could not match', () => {
    const tool = new CreateSkillTool(buildSkillService() as never);

    expect(
      tool.inputSchema.safeParse({
        name: 'Renewal Playbook',
        label: 'Renewal playbook',
        description: 'Load before preparing a renewal',
        content: '# Renewals',
      }).success,
    ).toBe(false);
  });

  it('sends only the provided properties on update', async () => {
    const skillService = buildSkillService();
    const tool = new UpdateSkillTool(skillService as never);

    await tool.execute({
      input: tool.inputSchema.parse({ id: SKILL_ID, isActive: false }),
      context: { workspaceId: WORKSPACE_ID },
    });

    expect(skillService.update).toHaveBeenCalledWith(
      { id: SKILL_ID, isActive: false },
      WORKSPACE_ID,
    );
  });

  it('deletes a skill by id', async () => {
    const skillService = buildSkillService();
    const tool = new DeleteSkillTool(skillService as never);

    const result = await tool.execute({
      input: { id: SKILL_ID },
      context: { workspaceId: WORKSPACE_ID },
    });

    expect(skillService.delete).toHaveBeenCalledWith(SKILL_ID, WORKSPACE_ID);
    expect(result.success).toBe(true);
  });

  it('gets a skill with its content as Markdown', async () => {
    const tool = new GetSkillTool(buildSkillService() as never);

    const result = await tool.execute({
      input: { id: SKILL_ID },
      context: { workspaceId: WORKSPACE_ID },
    });

    expect(result.result).toMatchObject({
      name: 'renewal-playbook',
      content: '# Renewals',
    });
  });
});
