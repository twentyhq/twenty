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

const createRelatedRecordPathInputSchema = z.object({
  objectMetadataId: z.uuid().describe('Id of the object the path starts from'),
  firstFieldMetadataId: z
    .uuid()
    .describe('Relation field of that object, the first hop'),
  secondFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe('Relation field of the object reached by the first hop'),
  thirdFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe('Relation field of the object reached by the second hop'),
  isInherent: z
    .boolean()
    .nullable()
    .optional()
    .describe(
      'Whether access along the path is recomputed in the background with record access',
    ),
});

@DefineTool({
  name: 'create_related_record_path',
  category: ToolCategory.ROLE,
  accessPolicy: RELATED_RECORD_PATH_ACCESS_POLICY,
  description: `Create a related-record path (enterprise feature).

${RELATED_RECORD_PATH_TOOL_DESCRIPTION}
A path from an object with row-level rules opens its targets to everyone who reads its records: check with check_record_access afterwards.`,
})
export class CreateRelatedRecordPathTool extends BaseTool<
  typeof createRelatedRecordPathInputSchema
> {
  readonly inputSchema = createRelatedRecordPathInputSchema;

  constructor(
    private readonly relatedRecordPathService: RelatedRecordPathService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof createRelatedRecordPathInputSchema
  >): Promise<ToolOutput> {
    const relatedRecordPath = await this.relatedRecordPathService.create({
      input,
      workspaceId,
    });

    return {
      success: true,
      message: 'Related-record path created',
      result: { relatedRecordPath },
    };
  }
}
