import { z } from 'zod';

import { type SkillService } from 'src/engine/metadata-modules/skill/skill.service';

export const LIST_SKILLS_TOOL_NAME = 'list_skills';

const listSkillsInputSchema = z.object({});

type ListSkillsResult = {
  skills: {
    id: string;
    name: string;
    label: string;
    description: string | null;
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
  execute: async (): Promise<ListSkillsResult> => {
    const allSkills = await skillService.findAllFlatSkills(workspaceId);

    return {
      skills: allSkills.map(({ id, name, label, description }) => ({
        id,
        name,
        label,
        description,
      })),
      message:
        allSkills.length > 0
          ? `Found ${allSkills.length} skill(s).`
          : 'No skills are currently available in this workspace.',
    };
  },
});
