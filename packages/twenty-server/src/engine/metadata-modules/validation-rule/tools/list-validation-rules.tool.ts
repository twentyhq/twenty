/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MetadataToolIdentifierService } from 'src/engine/metadata-modules/object-metadata/tools/services/metadata-tool-identifier.service';
import { VALIDATION_RULE_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-read-access-policy.constant';
import { type ValidationRuleDTO } from 'src/engine/metadata-modules/validation-rule/dtos/validation-rule.dto';
import { VALIDATION_RULE_OBJECT_NAME_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-object-name-description.constant';
import { ValidationRuleService } from 'src/engine/metadata-modules/validation-rule/validation-rule.service';

const listValidationRulesInputSchema = z.strictObject({
  objectName: z.string().describe(VALIDATION_RULE_OBJECT_NAME_DESCRIPTION),
});

@DefineTool({
  name: 'list_validation_rules',
  isReadOnly: true,
  category: ToolCategory.METADATA,
  accessPolicy: VALIDATION_RULE_READ_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'List the validation rules of an object: conditions a record must meet to be saved.',
})
export class ListValidationRulesTool extends BaseTool<
  typeof listValidationRulesInputSchema
> {
  readonly inputSchema = listValidationRulesInputSchema;

  constructor(
    private readonly validationRuleService: ValidationRuleService,
    private readonly metadataToolIdentifierService: MetadataToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof listValidationRulesInputSchema>): Promise<
    ToolOutput<ValidationRuleDTO[]>
  > {
    const validationRules =
      await this.validationRuleService.findByObjectMetadataId({
        objectMetadataId:
          await this.metadataToolIdentifierService.getObjectMetadataIdOrThrow({
            workspaceId,
            objectName: input.objectName,
          }),
        workspaceId,
      });

    return {
      success: true,
      message: `Found ${validationRules.length} validation rule(s).`,
      result: validationRules,
    };
  }
}
