import { z } from 'zod';
import { tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

export const LOAD_SKILL_TOOL_NAME = 'load_skills';

const loadSkillInputSchema = z.object({
  skillNames: z
    .array(z.string())
    .describe(
      'Names of the skills to load (e.g., ["workflow-building", "data-manipulation"])',
    ),
});

type LoadSkillInput = z.infer<typeof loadSkillInputSchema>;

type LoadSkillResult = {
  skills: Array<{
    id: string;
    name: string;
    label: string;
    content: string;
  }>;
  notFound: string[];
  message: string;
};

type LoadSkillFunction = (names: string[]) => Promise<FlatSkill[]>;
type ListAvailableSkillNamesFunction = () => Promise<string[]>;

export const createLoadSkillTool = (
  loadSkills: LoadSkillFunction,
  listAvailableSkillNames: ListAvailableSkillNamesFunction,
) => ({
  description:
    'Load specialized skills for complex tasks. Returns detailed step-by-step instructions for building workflows, dashboards, manipulating data, or managing metadata. Call this before attempting complex operations.',
  inputSchema: loadSkillInputSchema,
  execute: async (parameters: LoadSkillInput): Promise<LoadSkillResult> => {
    const { skillNames } = parameters;

    const skills = await loadSkills(skillNames);

    if (skills.length === 0) {
      const availableNames = await listAvailableSkillNames();

      const availableMessage =
        availableNames.length > 0
          ? `Available skills: ${availableNames.join(', ')}.`
          : 'No skills are currently available in this workspace.';

      return {
        skills: [],
        notFound: skillNames,
        message: `No skills found with names: ${skillNames.join(', ')}. ${availableMessage}`,
      };
    }

    const loadedNames = new Set(skills.map((skill) => skill.name));
    const notFound = skillNames.filter((name) => !loadedNames.has(name));

    return {
      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        label: skill.label,
        content: tipTapDocumentToMarkdown(skill.content),
      })),
      notFound,
      message: `Loaded ${skills.map((skill) => skill.label).join(', ')}.${notFound.length > 0 ? ` Not found: ${notFound.join(', ')}.` : ''}`,
    };
  },
});
