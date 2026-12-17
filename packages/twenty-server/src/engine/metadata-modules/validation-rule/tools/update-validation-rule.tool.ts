/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { fieldReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/field-reference-schema.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VALIDATION_RULE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/validation-rule/constants/validation-rule-write-access-policy.constant';
import { type ValidationRuleDTO } from 'src/engine/metadata-modules/validation-rule/dtos/validation-rule.dto';
import { VALIDATION_RULE_MESSAGE_DESCRIPTION } from 'src/engine/metadata-modules/validation-rule/tools/constants/validation-rule-message-description.constant';
import { ValidationRuleService } from 'src/engine/metadata-modules/validation-rule/validation-rule.service';
import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';

const updateValidationRuleInputSchema = z.strictObject({
  id: z.uuid().describe('Validation rule ID'),
  name: z.string().optional().describe('Short rule name'),
  expression: z
    .string()
    .optional()
    .describe(VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION),
  message: z.string().optional().describe(VALIDATION_RULE_MESSAGE_DESCRIPTION),
  ...fieldReferenceSchema({
    prefix: 'error',
    description: 'Field the message is shown on (e.g. "closeDate")',
    idDescriptionSuffix: 'Null shows the message on the whole record.',
    nullable: 'id',
  }),
  isActive: z
    .boolean()
    .optional()
    .describe('Set false to turn the rule off without deleting it.'),
});

@DefineTool({
  name: 'update_validation_rule',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: VALIDATION_RULE_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Update a validation rule. Only the provided properties change. When the user is on a validation rule page (a settings path ending in /validation-rules/<id>, other than /validation-rules/new), requests about a rule are about that one. An active rule rejects an invalid expression with the reason; an inactive rule only checks its syntax until activated, so check it first with validate_validation_rule_expression. Keep the rule inactive unless the user asks to activate it.',
})
export class UpdateValidationRuleTool extends BaseTool<
  typeof updateValidationRuleInputSchema
> {
  readonly inputSchema = updateValidationRuleInputSchema;

  constructor(
    private readonly validationRuleService: ValidationRuleService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  async execute({
    input: { id, errorFieldName, ...update },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updateValidationRuleInputSchema>): Promise<
    ToolOutput<ValidationRuleDTO>
  > {
    const shouldResolveErrorFieldName =
      isDefined(errorFieldName) && update.errorFieldMetadataId === undefined;

    const resolvedUpdate = shouldResolveErrorFieldName
      ? {
          ...update,
          errorFieldMetadataId: await this.resolveErrorFieldMetadataIdOrThrow({
            workspaceId,
            validationRuleId: id,
            errorFieldName,
          }),
        }
      : update;

    const validationRule = await this.validationRuleService.update({
      input: { id, update: resolvedUpdate },
      workspaceId,
    });

    return {
      success: true,
      message: `Updated the validation rule "${validationRule.name}".`,
      result: validationRule,
    };
  }

  private async resolveErrorFieldMetadataIdOrThrow({
    workspaceId,
    validationRuleId,
    errorFieldName,
  }: {
    workspaceId: string;
    validationRuleId: string;
    errorFieldName: string;
  }): Promise<string | undefined> {
    const {
      flatValidationRuleMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMapsOrm,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatValidationRuleMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMapsOrm',
    ]);

    const validationRule = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: validationRuleId,
      flatEntityMaps: flatValidationRuleMaps,
    });

    // An unknown rule is reported by the update itself
    if (!isDefined(validationRule)) {
      return undefined;
    }

    return resolveFieldMetadataReferenceOrThrow({
      fieldName: errorFieldName,
      objectMetadataId: validationRule.objectMetadataId,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
      argumentName: 'errorFieldName',
    });
  }
}
