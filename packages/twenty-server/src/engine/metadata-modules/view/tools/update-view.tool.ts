import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-write-by-visibility-access-policy.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { VIEW_SETTINGS_TOOL_INPUT_SHAPE } from 'src/engine/metadata-modules/view/tools/constants/view-settings-tool-input-shape.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';

const updateViewInputSchema = z.object({
  id: z.uuid().describe('View ID to update'),
  ...VIEW_SETTINGS_TOOL_INPUT_SHAPE,
});

@DefineTool({
  name: 'update_view',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY,
  description:
    'Update the settings of a view: name, icon, type, privacy, grouping, kanban aggregate and calendar fields. Every setting you pass is applied; omitted ones stay unchanged. To change columns, filters or sorts too, use upsert_complete_view.',
})
export class UpdateViewTool extends BaseTool<typeof updateViewInputSchema> {
  readonly inputSchema = updateViewInputSchema;

  constructor(
    private readonly viewService: ViewService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<typeof updateViewInputSchema>): Promise<ToolOutput> {
    const existingView = await this.viewAccessService.findModifiableViewOrThrow(
      {
        viewId: input.id,
        accessContext: { workspaceId, userWorkspaceId, authContext },
        nextIsPrivate: input.isPrivate,
      },
    );

    const settingsFieldMetadataIds =
      await this.viewToolIdentifierService.resolveViewSettingsFieldMetadataIdsOrThrow(
        {
          workspaceId,
          objectMetadataId: existingView.objectMetadataId,
          settings: input,
          existingView,
        },
      );

    const view = await this.viewService.updateOne({
      updateViewInput: {
        id: input.id,
        name: input.name,
        icon: input.icon,
        type: input.type,
        isPrivate: input.isPrivate,
        kanbanAggregateOperation: input.kanbanAggregateOperation,
        calendarLayout: input.calendarLayout,
        ...settingsFieldMetadataIds,
      },
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `View "${view.name}" updated`,
      result: {
        id: view.id,
        name: view.name,
        objectMetadataId: view.objectMetadataId,
        type: view.type,
        icon: view.icon,
        isPrivate: view.isPrivate,
        mainGroupByFieldMetadataId: view.mainGroupByFieldMetadataId,
        calendarLayout: view.calendarLayout,
      },
    };
  }
}
