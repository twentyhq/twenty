import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type PageLayoutTabDTO } from 'src/engine/metadata-modules/page-layout-tab/dtos/page-layout-tab.dto';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

type RecordPageLayoutResult = Pick<PageLayoutDTO, 'id' | 'name'> & {
  objectMetadataId: string;
  tabs: (Pick<PageLayoutTabDTO, 'id' | 'title' | 'icon' | 'layoutMode'> & {
    widgets: (Pick<
      PageLayoutWidgetDTO,
      'id' | 'title' | 'type' | 'position'
    > & {
      layout: string | null;
      fieldName: string | null;
    })[];
  })[];
};

const getWidgetFieldName = ({
  widget,
  flatFieldMetadataMaps,
}: {
  widget: Pick<FlatPageLayoutWidget, 'configuration'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string | null => {
  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return null;
  }

  return (
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widget.configuration.fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    })?.name ?? null
  );
};

const listRecordPageLayoutsSchema = z.strictObject({
  objectName: z.string().trim().min(1),
});

@DefineTool({
  name: 'list_record_page_layouts',
  isReadOnly: true,
  description:
    "Find record-page layouts, active tabs and widgets for an object (singular or plural name): tab ids, layout modes, widget ids, titles and each widget's Layout (e.g. KANBAN). Use it to locate a widget to edit, and for place_front_component positions. Layouts are shared by every record of the object.",
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class ListRecordPageLayoutsTool extends BaseTool<
  typeof listRecordPageLayoutsSchema
> {
  readonly inputSchema = listRecordPageLayoutsSchema;

  constructor(
    private readonly pageLayoutService: PageLayoutService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context,
  }: ToolExecuteArgs<typeof listRecordPageLayoutsSchema>): Promise<
    ToolOutput<{ layouts: RecordPageLayoutResult[] }>
  > {
    try {
      const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
        await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: context.workspaceId,
            flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
          },
        );
      const objectMetadataId = getObjectMetadataIdByName({
        flatObjectMetadataMaps,
        objectName: parameters.objectName,
      });

      if (!isDefined(objectMetadataId)) {
        throw new PageLayoutException(
          `Object "${parameters.objectName}" not found`,
          PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
        );
      }

      const visibleFlatViewById =
        await this.metadataVisibilityService.findVisibleFlatViewById(
          context.workspaceId,
        );

      const layouts = await this.pageLayoutService.findBy({
        workspaceId: context.workspaceId,
        filter: {
          objectMetadataId,
          pageLayoutType: PageLayoutType.RECORD_PAGE,
        },
      });

      return {
        success: true,
        message: `Found ${layouts.length} record-page layout(s)`,
        result: {
          layouts: layouts.map(({ id, name, tabs }) => ({
            id,
            name,
            objectMetadataId,
            tabs:
              tabs
                ?.filter((tab) => tab.isActive)
                .sort((a, b) => a.position - b.position)
                .map(({ id, title, icon, position, layoutMode, widgets }) => ({
                  id,
                  title,
                  icon,
                  position,
                  layoutMode,
                  widgets:
                    widgets
                      ?.filter((widget) => widget.isActive)
                      .map((widget) => ({
                        id: widget.id,
                        title: widget.title,
                        type: widget.type,
                        position: widget.position,
                        layout: getPageLayoutWidgetLayoutAndView({
                          configuration: widget.configuration,
                          visibleFlatViewById,
                        }).layout,
                        fieldName: getWidgetFieldName({
                          widget,
                          flatFieldMetadataMaps,
                        }),
                      })) ?? [],
                })) ?? [],
          })),
        },
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to list record-page layouts: ${error.message}`,
        error: error.message,
      };
    }
  }
}
