import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { normalizeIconName } from 'src/engine/core-modules/tool-provider/utils/normalize-icon-name.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { OBJECT_METADATA_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/object-metadata/constants/object-metadata-write-access-policy.constant';
import { ObjectMetadataService } from 'src/engine/metadata-modules/object-metadata/object-metadata.service';
import { updateObjectMetadataInputSchema } from 'src/engine/metadata-modules/object-metadata/tools/schemas/update-object-metadata-input.schema';
import { resolveUpdateObjectIdentifierFieldReferences } from 'src/engine/metadata-modules/object-metadata/tools/utils/resolve-update-object-identifier-field-references.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const updateManyObjectMetadataInputSchema = z.object({
  objects: z
    .array(updateObjectMetadataInputSchema)
    .min(1)
    .max(20)
    .describe('Objects to update (max 20).'),
});

@DefineTool({
  name: 'update_many_object_metadata',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: OBJECT_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Update multiple objects at once. Batch version of update_object_metadata. Applies the whole batch in one migration, so a rename (nameSingular or namePlural) or a label identifier change cannot share a batch with another object: send each of those as its own call.',
})
export class UpdateManyObjectMetadataTool extends BaseTool<
  typeof updateManyObjectMetadataInputSchema
> {
  readonly inputSchema = updateManyObjectMetadataInputSchema;

  constructor(
    private readonly objectMetadataService: ObjectMetadataService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof updateManyObjectMetadataInputSchema
  >): Promise<ToolOutput> {
    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);
    await this.objectMetadataService.updateManyObjects({
      updateObjectInputs: input.objects.map((object) => {
        const { id, icon, ...update } =
          resolveUpdateObjectIdentifierFieldReferences({
            updateObjectInput: object,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
          });
        const normalizedIcon = normalizeIconName(icon);

        return {
          id,
          update: {
            ...update,
            ...(isDefined(normalizedIcon) ? { icon: normalizedIcon } : {}),
          },
        };
      }),
      workspaceId,
    });

    return {
      success: true,
      message: `Updated ${input.objects.length} object(s).`,
    };
  }
}
