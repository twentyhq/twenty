/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { RecordShareAccessLevel } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { RECORD_SHARING_TOOL_NAMES } from 'src/engine/permissions/record-share/constants/record-sharing-tool-names.constant';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { RecordSharingWriteService } from 'src/engine/permissions/record-share/services/record-sharing-write.service';
import {
  EXACTLY_ONE_PRINCIPAL_MESSAGE,
  hasExactlyOnePrincipal,
  recordSharingPrincipalFields,
  recordSharingTargetFields,
} from 'src/engine/permissions/internal/record-share/tools/schemas/record-sharing-tool.schema';
import { runRecordSharingTool } from 'src/engine/permissions/internal/record-share/tools/utils/run-record-sharing-tool.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const shareRecordInputSchema = z
  .strictObject({
    ...recordSharingTargetFields,
    ...recordSharingPrincipalFields,
    accessLevel: z
      .enum([
        RecordShareAccessLevel.READ,
        RecordShareAccessLevel.READ_WRITE,
        RecordShareAccessLevel.FULL,
      ])
      .default(RecordShareAccessLevel.READ)
      .describe(
        'READ to view the record, READ_WRITE to also edit it, FULL to also manage who it is shared with. Defaults to READ.',
      ),
  })
  .refine(hasExactlyOnePrincipal, { message: EXACTLY_ONE_PRINCIPAL_MESSAGE });

@DefineTool({
  name: RECORD_SHARING_TOOL_NAMES.shareRecord,
  isDestructive: true,
  category: ToolCategory.ACTION,
  accessPolicy: RECORD_SHARING_ACCESS_POLICY,
  description:
    'Share one record with a workspace member or with every member of a role, at READ, READ_WRITE or FULL access. Sharing again with the same member or role replaces their access level. Only works on objects that support record-level sharing, and only when you can manage the sharing of that record (see get_record_sharing). Find member ids with find_records on workspaceMember and role ids with list_roles.',
})
export class ShareRecordTool extends BaseTool<typeof shareRecordInputSchema> {
  readonly inputSchema = shareRecordInputSchema;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordSharingWriteService: RecordSharingWriteService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof shareRecordInputSchema>): Promise<ToolOutput> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(context.workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return runRecordSharingTool({
      context,
      objectName: input.objectName,
      flatObjectMetadataMaps,
      failureMessage: 'Failed to share record',
      run: async ({ objectMetadataId, authContext }) => ({
        success: true,
        message: `Shared ${input.objectName} record with ${isDefined(input.workspaceMemberId) ? 'workspace member' : 'role'} at ${input.accessLevel} access`,
        result: await this.recordSharingWriteService.setShare({
          objectMetadataId,
          recordId: input.recordId,
          principal: {
            workspaceMemberId: input.workspaceMemberId ?? undefined,
            roleId: input.roleId ?? undefined,
          },
          accessLevel: input.accessLevel,
          authContext,
        }),
      }),
    });
  }
}
