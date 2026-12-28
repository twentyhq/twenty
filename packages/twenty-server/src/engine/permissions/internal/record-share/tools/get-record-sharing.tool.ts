/* @license Enterprise */

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { RECORD_SHARING_TOOL_NAMES } from 'src/engine/permissions/record-share/constants/record-sharing-tool-names.constant';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { recordSharingTargetFields } from 'src/engine/permissions/internal/record-share/tools/schemas/record-sharing-tool.schema';
import { runRecordSharingTool } from 'src/engine/permissions/internal/record-share/tools/utils/run-record-sharing-tool.util';
import { RecordSharingReadService } from 'src/engine/permissions/internal/record-share/services/record-sharing-read.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const getRecordSharingInputSchema = z.strictObject(recordSharingTargetFields);

@DefineTool({
  name: RECORD_SHARING_TOOL_NAMES.getRecordSharing,
  isReadOnly: true,
  category: ToolCategory.ACTION,
  accessPolicy: RECORD_SHARING_ACCESS_POLICY,
  description: `Show who can access one record and why, as the record's Share panel does.

Returns: isShareable (whether the object supports record-level sharing), isPrivate, canManageSharing (whether you may change it), your own permissions on the record, the roles with their access to the object, and shares (one per member or role, with accessLevel and rowCause: MANUAL for a share someone added, otherwise the rule or owner that grants it).
Only shares with rowCause MANUAL can be removed with unshare_record. To explain why a given member can or cannot reach a record, use check_record_access.`,
})
export class GetRecordSharingTool extends BaseTool<
  typeof getRecordSharingInputSchema
> {
  readonly inputSchema = getRecordSharingInputSchema;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordSharingReadService: RecordSharingReadService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof getRecordSharingInputSchema>): Promise<ToolOutput> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(context.workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return runRecordSharingTool({
      context,
      objectName: input.objectName,
      flatObjectMetadataMaps,
      failureMessage: 'Failed to read record sharing',
      run: async ({ objectMetadataId, authContext }) => ({
        success: true,
        message: `Sharing of ${input.objectName} record`,
        result: await this.recordSharingReadService.findRecordSharingPanel({
          objectMetadataId,
          recordId: input.recordId,
          authContext,
          principals:
            await this.principalPermissionsReadService.resolvePermissionsPrincipals(
              { authContext },
            ),
        }),
      }),
    });
  }
}
