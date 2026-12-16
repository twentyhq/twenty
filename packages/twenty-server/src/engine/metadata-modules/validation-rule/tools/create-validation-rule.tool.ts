/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { fieldReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/field-reference-schema.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MetadataToolIdentifierService } from 'src/engine/metadata-modules/object-metadata/tools/services/metadata-tool-identifier.service';
import { VALIDATION_RULE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-write-access-policy.constant';
import { type ValidationRuleDTO } from 'src/engine/metadata-modules/validation-rule/dtos/validation-rule.dto';
import { VALIDATION_RULE_MESSAGE_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-message-description.constant';
import { VALIDATION_RULE_OBJECT_NAME_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-object-name-description.constant';
import { ValidationRuleService } from 'src/engine/metadata-modules/validation-rule/validation-rule.service';
import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';

const createValidationRuleInputSchema = z.strictObject({
  objectName: z.string().describe(VALIDATION_RULE_OBJECT_NAME_DESCRIPTION),
  name: z.string().describe('Short rule name'),
  expression: z
    .string()
    .describe(VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION),
  message: z.string().describe(VALIDATION_RULE_MESSAGE_DESCRIPTION),
  ...fieldReferenceSchema({
    prefix: 'error',
    description:
      'Field the message is shown on (e.g. "closeDate"). Omit to show it on the whole record.',
  }),
  isActive: z
    .boolean()
    .optional()
    .describe(
      'Whether the rule blocks saves right away. Defaults to true. Set false to save a draft: an inactive rule blocks nothing and only its syntax is checked.',
    ),
});

@DefineTool({
  name: 'create_validation_rule',
  category: ToolCategory.METADATA,
  accessPolicy: VALIDATION_RULE_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Create a validation rule on an object. It blocks saves right away; pass isActive: false to save it as an inactive draft and activate it later with update_validation_rule. Check the expression first with validate_validation_rule_expression. An active rule rejects an invalid expression with the reason. When the user is on a validation rule page (a settings path ending in /validation-rules/<id>, other than /validation-rules/new), they mean that rule: update it with update_validation_rule instead of creating another one.',
})
export class CreateValidationRuleTool extends BaseTool<
  typeof createValidationRuleInputSchema
> {
  readonly inputSchema = createValidationRuleInputSchema;

  constructor(
    private readonly validationRuleService: ValidationRuleService,
    private readonly metadataToolIdentifierService: MetadataToolIdentifierService,
    private readonly metadataReferenceResolverService: MetadataReferenceResolverService,
  ) {
    super();
  }

  async execute({
    input: { objectName, errorFieldName, errorFieldMetadataId, ...input },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof createValidationRuleInputSchema>): Promise<
    ToolOutput<ValidationRuleDTO>
  > {
    const objectMetadataId =
      await this.metadataToolIdentifierService.getObjectMetadataIdOrThrow({
        workspaceId,
        objectName,
      });
    const metadataReferences =
      await this.metadataReferenceResolverService.load(workspaceId);

    const validationRule = await this.validationRuleService.create({
      input: {
        ...input,
        objectMetadataId,
        errorFieldMetadataId:
          metadataReferences.optionalFieldIdOrThrow({
            objectMetadataId,
            id: errorFieldMetadataId,
            name: errorFieldName,
            argumentName: 'errorFieldName',
          }) ?? undefined,
      },
      workspaceId,
    });

    return {
      success: true,
      message: `Created the validation rule "${validationRule.name}".`,
      result: validationRule,
    };
  }
}
