import { ToolCategory } from 'twenty-shared/ai';
import { isDefined, tipTapDocumentToMarkdown } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { SKILL_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/skill/constants/skill-read-access-policy.constant';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { toSkillToolResult } from 'src/engine/metadata-modules/skill/tools/utils/to-skill-tool-result.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

const getSkillInputSchema = z.strictObject({
  id: z.uuid().describe('Skill ID, from list_skills or load_skills'),
});

@DefineTool({
  name: 'get_skill',
  category: ToolCategory.SKILL,
  accessPolicy: SKILL_READ_ACCESS_POLICY,
  icon: 'IconBook',
  isReadOnly: true,
  description:
    'Get a skill by id, inactive ones included, with its Markdown content. Read it before update_skill so an edit keeps what should stay.',
})
export class GetSkillTool extends BaseTool<typeof getSkillInputSchema> {
  readonly inputSchema = getSkillInputSchema;

  constructor(
    private readonly skillService: SkillService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context,
  }: ToolExecuteArgs<typeof getSkillInputSchema>): Promise<ToolOutput> {
    const skill = await this.skillService.findById(id, context.workspaceId);

    if (
      !isDefined(skill) ||
      !isApplicationReachable({
        reachableApplications: await resolveToolCallerReachableApplications({
          applicationAccessService: this.applicationAccessService,
          context,
          operation: 'read',
        }),
        applicationId: skill.applicationId,
      })
    ) {
      return {
        success: false,
        message: `Skill "${id}" not found`,
        error: 'SKILL_NOT_FOUND',
      };
    }

    return {
      success: true,
      message: `Retrieved the skill "${skill.label}"`,
      result: {
        ...toSkillToolResult(skill),
        content: tipTapDocumentToMarkdown(skill.content),
      },
    };
  }
}
