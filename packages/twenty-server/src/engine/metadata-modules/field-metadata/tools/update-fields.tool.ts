import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { normalizeIconName } from 'src/engine/core-modules/tool-provider/utils/normalize-icon-name.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FIELD_METADATA_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/field-metadata/constants/field-metadata-write-access-policy.constant';
import { FieldMetadataService } from 'src/engine/metadata-modules/field-metadata/services/field-metadata.service';
import { updateFieldMetadataInputSchema } from 'src/engine/metadata-modules/field-metadata/tools/schemas/update-field-metadata-input.schema';

const updateFieldsInputSchema = z.strictObject({
  fields: z
    .array(updateFieldMetadataInputSchema)
    .min(1)
    .max(20)
    .describe('Fields to update (max 20).'),
});

@DefineTool({
  name: 'update_fields',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: FIELD_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Update fields: give each its id and the properties to change. Fields are updated in turn; if one fails, the ones before it stay updated and the error names the failing one.',
})
export class UpdateFieldsTool extends BaseTool<typeof updateFieldsInputSchema> {
  readonly inputSchema = updateFieldsInputSchema;

  constructor(private readonly fieldMetadataService: FieldMetadataService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updateFieldsInputSchema>): Promise<ToolOutput> {
    const updatedFields: {
      id: string;
      name: string;
      label: string;
      type: string;
    }[] = [];

    // each update runs its own migration, and concurrent ones race on the workspace schema
    for (const { id, icon, ...update } of input.fields) {
      const normalizedIcon = normalizeIconName(icon);

      try {
        const flatFieldMetadata =
          await this.fieldMetadataService.updateOneField({
            updateFieldInput: {
              id,
              ...update,
              ...(isDefined(normalizedIcon) ? { icon: normalizedIcon } : {}),
            } as Parameters<
              typeof this.fieldMetadataService.updateOneField
            >[0]['updateFieldInput'],
            workspaceId,
          });

        updatedFields.push({
          id: flatFieldMetadata.id,
          name: flatFieldMetadata.name,
          label: flatFieldMetadata.label,
          type: flatFieldMetadata.type,
        });
      } catch (error) {
        throw new ToolPartialResultError({
          partialOutput: {
            message: `Confirmed ${updatedFields.length} of ${input.fields.length} field updates. Stopped on field ${id}. Check this field before continuing. Do not repeat confirmed updates.`,
            result: {
              fields: updatedFields,
              unattemptedFieldIds: input.fields
                .slice(updatedFields.length + 1)
                .map((field) => field.id),
            },
          },
          failure: error,
        });
      }
    }

    return {
      success: true,
      message: `Updated ${updatedFields.length} field(s).`,
      result: { fields: updatedFields },
    };
  }
}
