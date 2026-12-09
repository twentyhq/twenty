import { ToolCategory } from 'twenty-shared/ai';
import { ViewType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-write-by-visibility-access-policy.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { VIEW_SETTINGS_TOOL_INPUT_SHAPE } from 'src/engine/metadata-modules/view/tools/constants/view-settings-tool-input-shape.constant';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createViewInputSchema = z.object({
  ...VIEW_SETTINGS_TOOL_INPUT_SHAPE,
  name: z.string().describe('View name'),
  objectNameSingular: z
    .string()
    .describe(
      'Object name this view is for (e.g., "task", "person", "company")',
    ),
  icon: VIEW_SETTINGS_TOOL_INPUT_SHAPE.icon.default('IconList'),
  type: VIEW_SETTINGS_TOOL_INPUT_SHAPE.type.default(ViewType.TABLE),
  isPrivate: VIEW_SETTINGS_TOOL_INPUT_SHAPE.isPrivate.default(false),
  fieldNames: z
    .array(z.string())
    .optional()
    .describe(
      'Field names to display in the view as columns (for TABLE) or cards (for KANBAN/CALENDAR). Fields are displayed in the order provided. Use get_field_metadata to find available field names.',
    ),
});

@DefineTool({
  name: 'create_view',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY,
  description:
    'Create a new view for an object. Views define how records are displayed. For KANBAN views, mainGroupByFieldName is required and must be a SELECT field (e.g., "stage", "status"). For CALENDAR views, calendarFieldName and calendarLayout are required.',
})
export class CreateViewTool extends BaseTool<typeof createViewInputSchema> {
  readonly inputSchema = createViewInputSchema;

  constructor(
    private readonly viewService: ViewService,
    private readonly viewFieldService: ViewFieldService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
    private readonly viewAccessService: ViewAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<typeof createViewInputSchema>): Promise<ToolOutput> {
    await this.viewAccessService.canUserCreateView({
      isPrivate: input.isPrivate,
      accessContext: { workspaceId, userWorkspaceId, authContext },
    });

    const objectMetadataId =
      await this.viewToolIdentifierService.resolveObjectMetadataIdOrThrow({
        workspaceId,
        objectNameSingular: input.objectNameSingular,
      });

    const settingsFieldMetadataIds =
      await this.viewToolIdentifierService.resolveViewSettingsFieldMetadataIdsOrThrow(
        { workspaceId, objectMetadataId, settings: input },
      );

    const fieldMetadataIds = isNonEmptyArray(input.fieldNames)
      ? await Promise.all(
          input.fieldNames.map((fieldName) =>
            this.viewToolIdentifierService.resolveFieldMetadataIdOrThrow({
              workspaceId,
              objectMetadataId,
              fieldName,
            }),
          ),
        )
      : [];

    const view = await this.viewService.createOne({
      createViewInput: {
        name: input.name,
        objectMetadataId,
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

    if (isNonEmptyArray(fieldMetadataIds)) {
      await this.viewFieldService.createMany({
        createViewFieldInputs: fieldMetadataIds.map(
          (fieldMetadataId, index) => ({
            viewId: view.id,
            fieldMetadataId,
            isVisible: true,
            size: 150,
            position: index,
          }),
        ),
        workspaceId,
        authContext,
      });
    }

    return {
      success: true,
      message: `View "${view.name}" created`,
      result: {
        id: view.id,
        name: view.name,
        objectNameSingular: input.objectNameSingular,
        type: view.type,
        icon: view.icon,
        isPrivate: view.isPrivate,
      },
    };
  }
}
