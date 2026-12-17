/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { RECORD_SHARING_TOOL_NAMES } from 'src/engine/permissions/record-share/constants/record-sharing-tool-names.constant';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { PrivateRecordWriteService } from 'src/engine/permissions/private-record/services/private-record-write.service';
import { recordSharingTargetFields } from 'src/engine/permissions/internal/record-share/tools/schemas/record-sharing-tool.schema';
import { runRecordSharingTool } from 'src/engine/permissions/internal/record-share/tools/utils/run-record-sharing-tool.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const setRecordPrivateInputSchema = z.strictObject({
  ...recordSharingTargetFields,
  isPrivate: z
    .boolean()
    .describe(
      'true to make the record private, false to open it again to everyone the role permissions allow',
    ),
});

@DefineTool({
  name: RECORD_SHARING_TOOL_NAMES.setRecordPrivate,
  isDestructive: true,
  category: ToolCategory.ACTION,
  accessPolicy: RECORD_SHARING_ACCESS_POLICY,
  description:
    "Make one record private or open it again. A private record is visible only to its creator and to the members and roles it is shared with (share_record), whatever their role's object permissions grant. Only available when private records are enabled on the workspace, and only when you can manage the sharing of the record (see get_record_sharing).",
})
export class SetRecordPrivateTool extends BaseTool<
  typeof setRecordPrivateInputSchema
> {
  readonly inputSchema = setRecordPrivateInputSchema;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly privateRecordWriteService: PrivateRecordWriteService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof setRecordPrivateInputSchema>): Promise<ToolOutput> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(context.workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return runRecordSharingTool({
      context,
      objectName: input.objectName,
      flatObjectMetadataMaps,
      failureMessage: 'Failed to change record privacy',
      run: async ({ objectMetadataId, authContext }) => ({
        success: true,
        message: `${input.objectName} record is now ${input.isPrivate ? 'private' : 'open'}`,
        result: await this.privateRecordWriteService.setRecordPrivacy({
          objectMetadataId,
          recordId: input.recordId,
          isPrivate: input.isPrivate,
          authContext,
        }),
      }),
    });
  }
}
