import { isValidSkillName, ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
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
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

const updateSkillInputSchema = z.strictObject({
  id: z.uuid().describe('Skill ID, from list_skills or load_skills'),
  name: z
    .string()
    .refine(isValidSkillName, 'Invalid skill name')
    .optional()
    .describe(SKILL_NAME_DESCRIPTION),
  label: z.string().min(1).optional().describe('Display name'),
  description: z
    .string()
    .min(1)
    .optional()
    .describe(SKILL_DESCRIPTION_DESCRIPTION),
  content: z
    .string()
    .min(1)
    .optional()
    .describe(`${SKILL_CONTENT_DESCRIPTION} Replaces the whole content.`),
  icon: z.string().optional().describe('Tabler icon name, e.g. IconBook'),
  isActive: z
    .boolean()
    .optional()
    .describe('Set false to stop agents from loading it without deleting it.'),
});

@DefineTool({
  name: 'update_skill',
  category: ToolCategory.SKILL,
  accessPolicy: SKILL_WRITE_ACCESS_POLICY,
  icon: 'IconBook',
  isDestructive: true,
  description:
    'Update a skill. Only the provided properties change. Standard skills that ship with Twenty cannot be edited; create a workspace skill instead.',
})
export class UpdateSkillTool extends BaseTool<typeof updateSkillInputSchema> {
  readonly inputSchema = updateSkillInputSchema;

  constructor(
    private readonly skillService: SkillService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof updateSkillInputSchema>): Promise<ToolOutput> {
    const { id } = input;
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

    const skill = await this.skillService.update(input, context.workspaceId);

    return {
      success: true,
      message: `Updated the skill "${skill.label}"`,
      result: toSkillToolResult(skill),
    };
  }
}
