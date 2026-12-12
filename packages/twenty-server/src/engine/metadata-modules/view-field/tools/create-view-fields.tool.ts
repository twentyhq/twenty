import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { createViewFieldInputSchema } from 'src/engine/metadata-modules/view-field/tools/schemas/create-view-field-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createViewFieldsInputSchema = z.strictObject({
  viewFields: z
    .array(createViewFieldInputSchema)
    .min(1)
    .max(50)
    .describe('Columns to add (1-50); they can target different views.'),
});

@DefineTool({
  name: 'create_view_fields',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FIELD_ACCESS_POLICY,
  description:
    'Add columns to views, each by field name (e.g. "amount"). Use list_views to find the viewId. All are created in one migration: if one is invalid, none is created.',
})
export class CreateViewFieldsTool extends BaseTool<
  typeof createViewFieldsInputSchema
> {
  readonly inputSchema = createViewFieldsInputSchema;

  constructor(
    private readonly viewFieldService: ViewFieldService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof createViewFieldsInputSchema>): Promise<ToolOutput> {
    const views = await Promise.all(
      input.viewFields.map(({ viewId }) =>
        this.viewAccessService.findModifiableViewOrThrow({
          viewId,
          authContext,
        }),
      ),
    );

    const fieldReferences = await Promise.all(
      input.viewFields.map((viewField, index) =>
        this.viewToolIdentifierService.resolveViewFieldReferencesOrThrow({
          workspaceId,
          objectMetadataId: views[index].objectMetadataId,
          viewField,
        }),
      ),
    );

    const nextPositionByViewId = await this.getNextPositionByViewId({
      workspaceId,
      viewIds: input.viewFields
        .filter((viewField) => !isDefined(viewField.position))
        .map((viewField) => viewField.viewId),
      requestedViewFields: input.viewFields,
    });

    const viewFields = await this.viewFieldService.createMany({
      createViewFieldInputs: input.viewFields.map((viewField, index) => ({
        viewId: viewField.viewId,
        fieldMetadataId: fieldReferences[index].fieldMetadataId,
        isVisible: viewField.isVisible,
        size: viewField.size,
        position:
          viewField.position ??
          this.takeNextPosition({
            nextPositionByViewId,
            viewId: viewField.viewId,
          }),
        aggregateOperation: viewField.aggregateOperation,
        isCanonical: viewField.isCanonical,
        relationTargetFieldMetadataId:
          fieldReferences[index].relationTargetFieldMetadataId,
        relationScope: viewField.relationScope,
        label: viewField.label,
      })),
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `Created ${viewFields.length} view field(s)`,
      result: {
        viewFields: viewFields.map((viewField) => ({
          id: viewField.id,
          viewId: viewField.viewId,
          fieldMetadataId: viewField.fieldMetadataId,
          position: viewField.position,
          isVisible: viewField.isVisible,
        })),
      },
    };
  }

  private async getNextPositionByViewId({
    workspaceId,
    viewIds,
    requestedViewFields,
  }: {
    workspaceId: string;
    viewIds: string[];
    requestedViewFields: { viewId: string; position?: number }[];
  }): Promise<Map<string, number>> {
    const uniqueViewIds = [...new Set(viewIds)];

    const existingViewFieldsByView = await Promise.all(
      uniqueViewIds.map((viewId) =>
        this.viewFieldService.findByViewId({ workspaceId, viewId }),
      ),
    );

    return new Map(
      uniqueViewIds.map((viewId, index) => [
        viewId,
        Math.max(
          -1,
          ...existingViewFieldsByView[index].map(
            (viewField) => viewField.position,
          ),
          ...requestedViewFields
            .filter((viewField) => viewField.viewId === viewId)
            .map((viewField) => viewField.position ?? -1),
        ) + 1,
      ]),
    );
  }

  private takeNextPosition({
    nextPositionByViewId,
    viewId,
  }: {
    nextPositionByViewId: Map<string, number>;
    viewId: string;
  }): number {
    const position = nextPositionByViewId.get(viewId) ?? 0;

    nextPositionByViewId.set(viewId, position + 1);

    return position;
  }
}
