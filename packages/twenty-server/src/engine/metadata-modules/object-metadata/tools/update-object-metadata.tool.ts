import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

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

@DefineTool({
  name: 'update_object_metadata',
  isDestructive: true,
  category: ToolCategory.METADATA,
  accessPolicy: OBJECT_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Update an object. Provide its id and the properties to change. Set the record title field with labelIdentifierFieldName.',
})
export class UpdateObjectMetadataTool extends BaseTool<
  typeof updateObjectMetadataInputSchema
> {
  readonly inputSchema = updateObjectMetadataInputSchema;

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
    typeof updateObjectMetadataInputSchema
  >): Promise<ToolOutput> {
    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);
    const { id, icon, ...update } =
      resolveUpdateObjectIdentifierFieldReferences({
        updateObjectInput: input,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
      });
    const normalizedIcon = normalizeIconName(icon);

    const flatObjectMetadata = await this.objectMetadataService.updateOneObject(
      {
        updateObjectInput: {
          id,
          update: {
            ...update,
            ...(isDefined(normalizedIcon) ? { icon: normalizedIcon } : {}),
          },
        },
        workspaceId,
      },
    );

    return {
      success: true,
      message: `Updated the object "${flatObjectMetadata.nameSingular}".`,
      result: {
        id: flatObjectMetadata.id,
        nameSingular: flatObjectMetadata.nameSingular,
        labelSingular: flatObjectMetadata.labelSingular,
      },
    };
  }
}
