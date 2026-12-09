import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { SKILL_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/skill/constants/skill-access-policies.constant';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { toSkillToolResult } from 'src/engine/metadata-modules/skill/tools/utils/to-skill-tool-result.util';

const deleteSkillInputSchema = z.object({
  id: z.uuid().describe('Skill ID, from list_skills or load_skills'),
});

@DefineTool({
  name: 'delete_skill',
  category: ToolCategory.SKILL,
  accessPolicy: SKILL_WRITE_ACCESS_POLICY,
  icon: 'IconBook',
  isDestructive: true,
  description:
    'Permanently delete a workspace skill. To hide it from agents but keep it, set isActive to false with update_skill instead.',
})
export class DeleteSkillTool extends BaseTool<typeof deleteSkillInputSchema> {
  readonly inputSchema = deleteSkillInputSchema;

  constructor(private readonly skillService: SkillService) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof deleteSkillInputSchema>): Promise<ToolOutput> {
    const skill = await this.skillService.delete(id, workspaceId);

    return {
      success: true,
      message: `Deleted the skill "${skill.label}"`,
      result: toSkillToolResult(skill),
    };
  }
}
