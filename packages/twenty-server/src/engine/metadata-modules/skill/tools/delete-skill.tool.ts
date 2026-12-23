import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { SKILL_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/skill/constants/skill-write-access-policy.constant';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { toSkillToolResult } from 'src/engine/metadata-modules/skill/tools/utils/to-skill-tool-result.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

const deleteSkillInputSchema = z.strictObject({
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

  constructor(
    private readonly skillService: SkillService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context,
  }: ToolExecuteArgs<typeof deleteSkillInputSchema>): Promise<ToolOutput> {
    const existingSkill = await this.skillService.findById(
      id,
      context.workspaceId,
    );

    if (
      !isDefined(existingSkill) ||
      !isApplicationReachable({
        reachableApplications: await resolveToolCallerReachableApplications({
          applicationAccessService: this.applicationAccessService,
          context,
          operation: 'manage',
        }),
        applicationId: existingSkill.applicationId,
      })
    ) {
      return {
        success: false,
        message: `Skill "${id}" not found`,
        error: 'SKILL_NOT_FOUND',
      };
    }

    const skill = await this.skillService.delete(id, context.workspaceId);

    return {
      success: true,
      message: `Deleted the skill "${skill.label}"`,
      result: toSkillToolResult(skill),
    };
  }
}
