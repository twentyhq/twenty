import { z } from 'zod';

import { type SkillService } from 'src/engine/metadata-modules/skill/skill.service';

export const LIST_SKILLS_TOOL_NAME = 'list_skills';

const listSkillsInputSchema = z.object({
  includeInactive: z
    .boolean()
    .optional()
    .describe(
      'Also list deactivated skills, which agents cannot load, e.g. to reactivate one with update_skill.',
    ),
});

type ListSkillsResult = {
  skills: {
    id: string;
    name: string;
    label: string;
    description: string | null;
    isActive: boolean;
  }[];
  message: string;
};

export const createListSkillsTool = (
  skillService: SkillService,
  workspaceId: string,
) => ({
  description:
    'List the active skills in the workspace with what each is for. Use it to pick skills for load_skills, or to get the id of one to edit.',
  inputSchema: listSkillsInputSchema,
  execute: async ({
    includeInactive = false,
  }: z.infer<typeof listSkillsInputSchema> = {}): Promise<ListSkillsResult> => {
    const skills = includeInactive
      ? await skillService.findAll(workspaceId)
      : await skillService.findAllFlatSkills(workspaceId);

    return {
      skills: skills.map(({ id, name, label, description, isActive }) => ({
        id,
        name,
        label,
        description: description ?? null,
        isActive,
      })),
      message:
        skills.length > 0
          ? `Found ${skills.length} skill(s).`
          : 'No skills are currently available in this workspace.',
    };
  },
});
