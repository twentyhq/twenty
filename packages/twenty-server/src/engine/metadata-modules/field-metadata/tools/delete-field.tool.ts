import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FIELD_METADATA_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/field-metadata/constants/field-metadata-write-access-policy.constant';
import { FieldMetadataService } from 'src/engine/metadata-modules/field-metadata/services/field-metadata.service';

const deleteFieldInputSchema = z.strictObject({
  id: z.string().uuid().describe('Field ID'),
});

@DefineTool({
  name: 'delete_field',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: FIELD_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Delete a field and its values. To hide it instead, set isActive to false with update_fields.',
})
export class DeleteFieldTool extends BaseTool<typeof deleteFieldInputSchema> {
  readonly inputSchema = deleteFieldInputSchema;

  constructor(private readonly fieldMetadataService: FieldMetadataService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof deleteFieldInputSchema>): Promise<ToolOutput> {
    const flatFieldMetadata = await this.fieldMetadataService.deleteOneField({
      deleteOneFieldInput: { id: input.id },
      workspaceId,
    });

    return {
      success: true,
      message: `Deleted the field "${flatFieldMetadata.name}".`,
      result: { id: flatFieldMetadata.id, deleted: true },
    };
  }
}
