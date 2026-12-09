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
import { resolveRelatedRecordPathHopsOrThrow } from 'src/engine/metadata-modules/related-record-path/tools/utils/resolve-related-record-path-hops-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const isInherentSchema = z
  .boolean()
  .nullable()
  .optional()
  .describe(
    'Whether access along the path is recomputed in the background with record access',
  );

const pathIdSchema = z
  .uuid()
  .describe('Id of the path, from list_related_record_paths');

const upsertRelatedRecordPathInputSchema = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('create'),
    objectName: z
      .string()
      .optional()
      .describe(
        'Object the path starts from, singular or plural (e.g. "opportunity")',
      ),
    objectMetadataId: z
      .uuid()
      .optional()
      .describe('Id of the object, instead of objectName'),
    firstFieldName: z
      .string()
      .optional()
      .describe('Relation field of that object, the first hop'),
    firstFieldMetadataId: z
      .uuid()
      .optional()
      .describe('Id of the first hop field, instead of firstFieldName'),
    secondFieldName: z
      .string()
      .nullable()
      .optional()
      .describe('Relation field of the object reached by the first hop'),
    secondFieldMetadataId: z
      .uuid()
      .nullable()
      .optional()
      .describe('Id of the second hop field, instead of secondFieldName'),
    thirdFieldName: z
      .string()
      .nullable()
      .optional()
      .describe('Relation field of the object reached by the second hop'),
    thirdFieldMetadataId: z
      .uuid()
      .nullable()
      .optional()
      .describe('Id of the third hop field, instead of thirdFieldName'),
    isInherent: isInherentSchema,
  }),
  z.object({
    operation: z.literal('update'),
    id: pathIdSchema,
    isActive: z
      .boolean()
      .nullable()
      .optional()
      .describe('Turn the path off without deleting it, or back on'),
    isInherent: isInherentSchema,
  }),
  z.object({
    operation: z.literal('delete'),
    id: pathIdSchema,
  }),
]);

@DefineTool({
  name: 'upsert_related_record_path',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: RELATED_RECORD_PATH_ACCESS_POLICY,
  description: `Create, update or delete one related-record path (enterprise feature).

${RELATED_RECORD_PATH_TOOL_DESCRIPTION}
operation "create" adds a path; "update" turns it on or off (isActive) or changes isInherent; "delete" removes it. The relation fields of a path cannot change: delete it and create another.
A path from an object with row-level rules opens its targets to everyone who reads its records: check with check_record_access afterwards.`,
})
export class UpsertRelatedRecordPathTool extends BaseTool<
  typeof upsertRelatedRecordPathInputSchema
> {
  readonly inputSchema = upsertRelatedRecordPathInputSchema;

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
    typeof upsertRelatedRecordPathInputSchema
  >): Promise<ToolOutput> {
    switch (input.operation) {
      case 'create': {
        const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatObjectMetadataMaps',
            'flatFieldMetadataMapsOrm',
          ]);

        const relatedRecordPath = await this.relatedRecordPathService.create({
          input: {
            ...resolveRelatedRecordPathHopsOrThrow({
              input,
              flatObjectMetadataMaps,
              flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
            }),
            isInherent: input.isInherent,
          },
          workspaceId,
        });

        return {
          success: true,
          message: 'Related-record path created',
          result: { relatedRecordPath },
        };
      }
      case 'update': {
        const relatedRecordPath = await this.relatedRecordPathService.update({
          input: {
            id: input.id,
            isActive: input.isActive,
            isInherent: input.isInherent,
          },
          workspaceId,
        });

        return {
          success: true,
          message: 'Related-record path updated',
          result: { relatedRecordPath },
        };
      }
      case 'delete': {
        const relatedRecordPath = await this.relatedRecordPathService.delete({
          id: input.id,
          workspaceId,
        });

        return {
          success: true,
          message: 'Related-record path deleted',
          result: { relatedRecordPath },
        };
      }
    }
  }
}
