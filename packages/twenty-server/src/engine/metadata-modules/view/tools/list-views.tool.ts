import { isNonEmptyString } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VIEW_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-read-access-policy.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const listViewsInputSchema = z.strictObject({
  objectName: z
    .string()
    .optional()
    .describe(
      'Only list the views of this object, singular or plural (e.g. "task" or "tasks"). Omit to list all views.',
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(50)
    .describe('Maximum views to return.'),
});

@DefineTool({
  name: 'list_views',
  isReadOnly: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_READ_ACCESS_POLICY,
  description:
    'List views in the workspace. Views define how records are displayed, filtered, and sorted.',
})
export class ListViewsTool extends BaseTool<typeof listViewsInputSchema> {
  readonly inputSchema = listViewsInputSchema;

  constructor(
    private readonly viewService: ViewService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof listViewsInputSchema>): Promise<ToolOutput> {
    const views = isNonEmptyString(input.objectName)
      ? await this.viewService.findByObjectMetadataId(
          workspaceId,
          await this.viewToolIdentifierService.resolveObjectMetadataIdOrThrow({
            workspaceId,
            objectName: input.objectName,
          }),
        )
      : await this.viewService.findByWorkspaceId(workspaceId);

    const limitedViews = views.slice(0, input.limit);

    return {
      success: true,
      message: `Found ${limitedViews.length} view(s)`,
      result: {
        views: limitedViews.map((view) => ({
          id: view.id,
          name: view.name,
          objectMetadataId: view.objectMetadataId,
          type: view.type,
          icon: view.icon,
          isPrivate: view.isPrivate,
          position: view.position,
        })),
      },
    };
  }
}
