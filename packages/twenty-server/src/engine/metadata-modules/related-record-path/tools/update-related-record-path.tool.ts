/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { RELATED_RECORD_PATH_ACCESS_POLICY } from 'src/engine/metadata-modules/related-record-path/constants/related-record-path-access-policy.constant';
import { RelatedRecordPathService } from 'src/engine/metadata-modules/related-record-path/related-record-path.service';
import { RELATED_RECORD_PATH_TOOL_DESCRIPTION } from 'src/engine/metadata-modules/related-record-path/tools/related-record-path-tool-description.constant';

const updateRelatedRecordPathInputSchema = z.object({
  id: z.uuid().describe('Id of the path, from list_related_record_paths'),
  isActive: z
    .boolean()
    .nullable()
    .optional()
    .describe('Turn the path off without deleting it, or back on'),
  isInherent: z
    .boolean()
    .nullable()
    .optional()
    .describe(
      'Whether access along the path is recomputed in the background with record access',
    ),
});

@DefineTool({
  name: 'update_related_record_path',
  category: ToolCategory.ROLE,
  accessPolicy: RELATED_RECORD_PATH_ACCESS_POLICY,
  description: `Turn a related-record path on or off (isActive), or change whether it is inherent (enterprise feature). The relation fields of a path cannot change: delete it and create another.

${RELATED_RECORD_PATH_TOOL_DESCRIPTION}`,
})
export class UpdateRelatedRecordPathTool extends BaseTool<
  typeof updateRelatedRecordPathInputSchema
> {
  readonly inputSchema = updateRelatedRecordPathInputSchema;

  constructor(
    private readonly relatedRecordPathService: RelatedRecordPathService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof updateRelatedRecordPathInputSchema
  >): Promise<ToolOutput> {
    const relatedRecordPath = await this.relatedRecordPathService.update({
      input,
      workspaceId,
    });

    return {
      success: true,
      message: 'Related-record path updated',
      result: { relatedRecordPath },
    };
  }
}
