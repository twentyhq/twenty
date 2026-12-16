import { isValidSkillName, ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { SKILL_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/skill/constants/skill-write-access-policy.constant';
import { SKILL_CONTENT_DESCRIPTION } from 'src/engine/metadata-modules/skill/constants/skill-content-description.constant';
import { SKILL_DESCRIPTION_DESCRIPTION } from 'src/engine/metadata-modules/skill/constants/skill-description-description.constant';
import { SKILL_NAME_DESCRIPTION } from 'src/engine/metadata-modules/skill/constants/skill-name-description.constant';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { toSkillToolResult } from 'src/engine/metadata-modules/skill/tools/utils/to-skill-tool-result.util';

const createSkillInputSchema = z.strictObject({
  name: z
    .string()
    .refine(isValidSkillName, 'Invalid skill name')
    .describe(SKILL_NAME_DESCRIPTION),
  label: z.string().min(1).describe('Display name'),
  description: z.string().min(1).describe(SKILL_DESCRIPTION_DESCRIPTION),
  content: z.string().min(1).describe(SKILL_CONTENT_DESCRIPTION),
  icon: z.string().optional().describe('Tabler icon name, e.g. IconBook'),
});

@DefineTool({
  name: 'create_skill',
  category: ToolCategory.SKILL,
  accessPolicy: SKILL_WRITE_ACCESS_POLICY,
  icon: 'IconBook',
  description:
    'Create a skill: reusable instructions any agent can load with load_skills, like a playbook or a house style. Check list_skills first so you do not duplicate one.',
})
export class CreateSkillTool extends BaseTool<typeof createSkillInputSchema> {
  readonly inputSchema = createSkillInputSchema;

  constructor(private readonly skillService: SkillService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof createSkillInputSchema>): Promise<ToolOutput> {
    const skill = await this.skillService.create(input, workspaceId);

    return {
      success: true,
      message: `Created the skill "${skill.label}"`,
      result: toSkillToolResult(skill),
    };
  }
}
