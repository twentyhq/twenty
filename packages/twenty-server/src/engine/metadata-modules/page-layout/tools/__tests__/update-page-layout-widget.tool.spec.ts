import { Test } from '@nestjs/testing';
import {
  AggregateOperations,
  FeatureFlagKey,
  PageLayoutTabLayoutMode,
  ViewFilterOperand,
  WidgetType,
} from 'twenty-shared/types';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { PageLayoutWidgetViewToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-view-tool.service';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { UpdatePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const WIDGET_ID = '20202020-ffff-4d02-bf25-6aeccf7ea419';
const OPPORTUNITY_OBJECT_ID = '20202020-dddd-4d02-bf25-6aeccf7ea419';
const AMOUNT_FIELD_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const STAGE_FIELD_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';

const buildDeps = () => ({
  pageLayoutWidgetService: {
    findByIdOrThrow: jest
      .fn()
      .mockResolvedValue({ objectMetadataId: OPPORTUNITY_OBJECT_ID }),
    update: jest.fn().mockImplementation(async ({ updateData }) => ({
      id: WIDGET_ID,
      title: 'Widget',
      type: WidgetType.GRAPH,
      position: {
        layoutMode: PageLayoutTabLayoutMode.GRID,
        row: 0,
        column: 0,
        rowSpan: 4,
        columnSpan: 4,
      },
      configuration: updateData.configuration,
    })),
  },
  pageLayoutToolService: {
    assertWidgetAvailableOnPageLayoutOrThrow: jest.fn(),
    computePageLayoutIdentifierMaps: jest.fn().mockResolvedValue({
      objectIdByName: {
        opportunity: OPPORTUNITY_OBJECT_ID,
        opportunities: OPPORTUNITY_OBJECT_ID,
      },
      fieldIdByObjectIdAndName: new Map([
        [`${OPPORTUNITY_OBJECT_ID}:amount`, AMOUNT_FIELD_ID],
        [`${OPPORTUNITY_OBJECT_ID}:stage`, STAGE_FIELD_ID],
      ]),
    }),
  },
  pageLayoutWidgetViewToolService: {
    loadContextOrThrow: jest.fn(),
  },
  featureFlagService: {
    isFeatureEnabled: jest.fn().mockResolvedValue(false),
  },
  workspaceManyOrAllFlatEntityMapsCacheService: {
    getOrRecomputeManyOrAllFlatEntityMaps: jest
      .fn()
      .mockResolvedValue({ flatRoleMaps: createEmptyFlatEntityMaps() }),
  },
});

const createTool = async (deps: ReturnType<typeof buildDeps>) => {
  const module = await Test.createTestingModule({
    providers: [
      UpdatePageLayoutWidgetTool,
      { provide: PageLayoutToolService, useValue: deps.pageLayoutToolService },
      {
        provide: PageLayoutWidgetService,
        useValue: deps.pageLayoutWidgetService,
      },
      {
        provide: PageLayoutWidgetViewToolService,
        useValue: deps.pageLayoutWidgetViewToolService,
      },
      { provide: FeatureFlagService, useValue: deps.featureFlagService },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: deps.workspaceManyOrAllFlatEntityMapsCacheService,
      },
    ],
  }).compile();

  return module.get(UpdatePageLayoutWidgetTool);
};

describe('update_page_layout_widget tool', () => {
  it('resolves filter field names using the existing widget object when the object is not changed', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        configuration: {
          configurationType: WidgetConfigurationType.AGGREGATE_CHART,
          aggregateFieldName: 'amount',
          aggregateOperation: AggregateOperations.SUM,
          displayDataLabel: false,
          filter: {
            recordFilters: [
              {
                fieldName: 'stage',
                operand: ViewFilterOperand.IS,
                value: '["WON"]',
              },
            ],
          },
        },
      }),
    });

    expect(result.success).toBe(true);
    expect(deps.pageLayoutWidgetService.findByIdOrThrow).toHaveBeenCalledWith({
      id: WIDGET_ID,
      workspaceId: WORKSPACE_ID,
    });

    const updateData = deps.pageLayoutWidgetService.update.mock.calls[0][0]
      .updateData as {
      configuration: {
        aggregateFieldMetadataId: string;
        filter: { recordFilters: Array<Record<string, unknown>> };
      };
    };

    expect(updateData.configuration.aggregateFieldMetadataId).toBe(
      AMOUNT_FIELD_ID,
    );
    expect(updateData.configuration.filter.recordFilters[0]).toMatchObject({
      fieldMetadataId: STAGE_FIELD_ID,
      operand: ViewFilterOperand.IS,
    });
    expect(updateData.configuration.filter.recordFilters[0]).not.toHaveProperty(
      'fieldName',
    );
  });

  it('resolves objectName to a UUID and uses it to resolve field names', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        objectName: 'opportunities',
        configuration: {
          configurationType: WidgetConfigurationType.AGGREGATE_CHART,
          aggregateFieldName: 'amount',
          aggregateOperation: AggregateOperations.SUM,
          displayDataLabel: false,
        },
      }),
    });

    expect(result.success).toBe(true);
    expect(deps.pageLayoutWidgetService.findByIdOrThrow).not.toHaveBeenCalled();

    const updateData = deps.pageLayoutWidgetService.update.mock.calls[0][0]
      .updateData as {
      objectMetadataId: string;
      objectName?: string;
      configuration: { aggregateFieldMetadataId: string };
    };

    expect(updateData.objectMetadataId).toBe(OPPORTUNITY_OBJECT_ID);
    expect(updateData).not.toHaveProperty('objectName');
    expect(updateData.configuration.aggregateFieldMetadataId).toBe(
      AMOUNT_FIELD_ID,
    );
  });

  it('does not resolve identifiers when only non-field properties change', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        title: 'Renamed widget',
      }),
    });

    expect(result.success).toBe(true);
    expect(
      deps.pageLayoutToolService.computePageLayoutIdentifierMaps,
    ).not.toHaveBeenCalled();
    expect(deps.pageLayoutWidgetService.findByIdOrThrow).not.toHaveBeenCalled();

    const updateData = deps.pageLayoutWidgetService.update.mock.calls[0][0]
      .updateData as Record<string, unknown>;

    expect(updateData).toEqual({ title: 'Renamed widget' });
  });

  it('refuses fieldDisplayMode sent together with configuration', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        fieldDisplayMode: FieldDisplayMode.CARD,
        configuration: {
          configurationType: WidgetConfigurationType.AGGREGATE_CHART,
          aggregateFieldName: 'amount',
          aggregateOperation: AggregateOperations.SUM,
          displayDataLabel: false,
        },
      }),
    });

    expect(result).toMatchObject({
      success: false,
      error: 'Send fieldDisplayMode and isUIEditable without configuration.',
    });
    expect(
      deps.pageLayoutWidgetViewToolService.loadContextOrThrow,
    ).not.toHaveBeenCalled();
    expect(deps.pageLayoutWidgetService.update).not.toHaveBeenCalled();
  });

  it('refuses a visibility with neither device nor roles', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({ widgetId: WIDGET_ID, visibility: {} }),
    });

    expect(result).toMatchObject({
      success: false,
      error:
        'visibility needs device or roles; use null to show the widget to everyone.',
    });
    expect(deps.pageLayoutWidgetService.update).not.toHaveBeenCalled();
  });

  it('refuses role visibility when conditional availability is not enabled', async () => {
    const deps = buildDeps();
    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        visibility: { roles: ['Sales'] },
      }),
    });

    expect(result).toMatchObject({
      success: false,
      error:
        'Role-based visibility is not enabled in this workspace; only device is available.',
    });
    expect(deps.featureFlagService.isFeatureEnabled).toHaveBeenCalledWith(
      FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
      WORKSPACE_ID,
    );
    expect(deps.pageLayoutWidgetService.update).not.toHaveBeenCalled();
  });

  it('refuses a role label that matches no assignable role when conditional availability is enabled', async () => {
    const deps = buildDeps();

    deps.featureFlagService.isFeatureEnabled.mockResolvedValue(true);

    const tool = await createTool(deps);

    const result = await tool.execute({
      context: { workspaceId: WORKSPACE_ID },
      input: tool.inputSchema.parse({
        widgetId: WIDGET_ID,
        visibility: { device: 'DESKTOP', roles: ['Sales'] },
      }),
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain(
      'Role "Sales" not found or not assignable to members.',
    );
    expect(deps.pageLayoutWidgetService.update).not.toHaveBeenCalled();
  });
});
