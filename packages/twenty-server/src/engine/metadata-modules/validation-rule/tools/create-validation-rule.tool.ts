/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MetadataToolIdentifierService } from 'src/engine/metadata-modules/object-metadata/tools/services/metadata-tool-identifier.service';
import { VALIDATION_RULE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-write-access-policy.constant';
import { type ValidationRuleDTO } from 'src/engine/metadata-modules/validation-rule/dtos/validation-rule.dto';
import { VALIDATION_RULE_MESSAGE_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-message-description.constant';
import { VALIDATION_RULE_OBJECT_NAME_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-object-name-description.constant';
import { ValidationRuleService } from 'src/engine/metadata-modules/validation-rule/validation-rule.service';
import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const createValidationRuleInputSchema = z.object({
  objectName: z.string().describe(VALIDATION_RULE_OBJECT_NAME_DESCRIPTION),
  name: z.string().describe('Short rule name'),
  expression: z
    .string()
    .describe(VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION),
  message: z.string().describe(VALIDATION_RULE_MESSAGE_DESCRIPTION),
  errorFieldName: z
    .string()
    .optional()
    .describe(
      'Field the message is shown on (e.g. "closeDate"). Omit to show it on the whole record.',
    ),
  errorFieldMetadataId: z
    .uuid()
    .optional()
    .describe(
      'ID of the field the message is shown on, instead of errorFieldName.',
    ),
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
    'Create a validation rule on an object. It blocks saves right away; pass isActive: false to save it as an inactive draft and activate it later with update_validation_rule. Check the expression first with validate_validation_rule_expression. An active rule rejects an invalid expression with the reason. When the user is on a validation rule page (a settings path ending in /validation-rules/<id>), they mean that rule: update it with update_validation_rule instead of creating another one.',
})
export class CreateValidationRuleTool extends BaseTool<
  typeof createValidationRuleInputSchema
> {
  readonly inputSchema = createValidationRuleInputSchema;

  constructor(
    private readonly validationRuleService: ValidationRuleService,
    private readonly metadataToolIdentifierService: MetadataToolIdentifierService,
    private readonly workspaceCacheService: WorkspaceCacheService,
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

    const validationRule = await this.validationRuleService.create({
      input: {
        ...input,
        objectMetadataId,
        errorFieldMetadataId: await this.resolveErrorFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId,
          errorFieldName,
          errorFieldMetadataId,
        }),
      },
      workspaceId,
    });

    return {
      success: true,
      message: `Created the validation rule "${validationRule.name}".`,
      result: validationRule,
    };
  }

  private async resolveErrorFieldMetadataIdOrThrow({
    workspaceId,
    objectMetadataId,
    errorFieldName,
    errorFieldMetadataId,
  }: {
    workspaceId: string;
    objectMetadataId: string;
    errorFieldName?: string;
    errorFieldMetadataId?: string;
  }): Promise<string | undefined> {
    if (!isDefined(errorFieldName) || isDefined(errorFieldMetadataId)) {
      return errorFieldMetadataId;
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);

    return resolveFieldMetadataReferenceOrThrow({
      fieldName: errorFieldName,
      objectMetadataId,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
      argumentName: 'errorFieldName',
    });
  }
}
