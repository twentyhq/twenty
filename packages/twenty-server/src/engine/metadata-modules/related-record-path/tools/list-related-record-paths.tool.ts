/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { RELATED_RECORD_PATH_ACCESS_POLICY } from 'src/engine/metadata-modules/related-record-path/constants/related-record-path-access-policy.constant';
import { RelatedRecordPathService } from 'src/engine/metadata-modules/related-record-path/related-record-path.service';
import { RELATED_RECORD_PATH_TOOL_DESCRIPTION } from 'src/engine/metadata-modules/related-record-path/tools/related-record-path-tool-description.constant';
import { toRelatedRecordPathSummary } from 'src/engine/metadata-modules/related-record-path/tools/utils/to-related-record-path-summary.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const listRelatedRecordPathsInputSchema = z.strictObject({
  objectName: z
    .string()
    .optional()
    .describe(
      'Only return the paths starting from this object (singular name)',
    ),
});

@DefineTool({
  name: 'list_related_record_paths',
  isReadOnly: true,
  category: ToolCategory.ROLE,
  accessPolicy: RELATED_RECORD_PATH_ACCESS_POLICY,
  description: `List the related-record paths of this workspace, with object and field names (enterprise feature).

${RELATED_RECORD_PATH_TOOL_DESCRIPTION}`,
})
export class ListRelatedRecordPathsTool extends BaseTool<
  typeof listRelatedRecordPathsInputSchema
> {
  readonly inputSchema = listRelatedRecordPathsInputSchema;

  constructor(
    private readonly relatedRecordPathService: RelatedRecordPathService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof listRelatedRecordPathsInputSchema
  >): Promise<ToolOutput> {
    const [
      relatedRecordPaths,
      { flatObjectMetadataMaps, flatFieldMetadataMaps },
    ] = await Promise.all([
      this.relatedRecordPathService.findAll({ workspaceId }),
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]),
    ]);

    const summaries = relatedRecordPaths
      .map((relatedRecordPath) =>
        toRelatedRecordPathSummary({
          relatedRecordPath,
          findObjectName: (objectMetadataId) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: objectMetadataId,
              flatEntityMaps: flatObjectMetadataMaps,
            })?.nameSingular,
          findFieldName: (fieldMetadataId) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: fieldMetadataId,
              flatEntityMaps: flatFieldMetadataMaps,
            })?.name,
        }),
      )
      .filter(
        ({ objectName }) =>
          !isDefined(input.objectName) || objectName === input.objectName,
      );

    return {
      success: true,
      message: `Found ${summaries.length} related-record path${summaries.length === 1 ? '' : 's'}`,
      result: { relatedRecordPaths: summaries },
    };
  }
}
