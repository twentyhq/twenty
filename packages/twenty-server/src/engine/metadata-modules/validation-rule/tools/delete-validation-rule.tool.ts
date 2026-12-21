/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VALIDATION_RULE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-write-access-policy.constant';
import { type ValidationRuleDTO } from 'src/engine/metadata-modules/validation-rule/dtos/validation-rule.dto';
import { ValidationRuleService } from 'src/engine/metadata-modules/validation-rule/validation-rule.service';

const deleteValidationRuleInputSchema = z.strictObject({
  id: z.uuid().describe('Validation rule ID'),
});

@DefineTool({
  name: 'delete_validation_rule',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: VALIDATION_RULE_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Permanently delete a validation rule. To stop a rule from blocking saves but keep it, set isActive to false with update_validation_rule instead.',
})
export class DeleteValidationRuleTool extends BaseTool<
  typeof deleteValidationRuleInputSchema
> {
  readonly inputSchema = deleteValidationRuleInputSchema;

  constructor(private readonly validationRuleService: ValidationRuleService) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof deleteValidationRuleInputSchema>): Promise<
    ToolOutput<ValidationRuleDTO>
  > {
    const validationRule = await this.validationRuleService.delete({
      id,
      workspaceId,
    });

    return {
      success: true,
      message: `Deleted the validation rule "${validationRule.name}".`,
      result: validationRule,
    };
  }
}
