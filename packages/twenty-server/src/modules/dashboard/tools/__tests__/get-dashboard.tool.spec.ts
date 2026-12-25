import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  FieldMetadataType,
  PageLayoutTabLayoutMode,
} from 'twenty-shared/types';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { GetDashboardTool } from 'src/modules/dashboard/tools/get-dashboard.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;

const AGG_FIELD_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const OWNER_FIELD_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';
const PERSON_OBJECT_ID = '20202020-dddd-4d02-bf25-6aeccf7ea419';
const PERSON_ADDRESS_FIELD_ID = '20202020-eeee-4d02-bf25-6aeccf7ea419';

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    'field-amount': {
      id: AGG_FIELD_ID,
      name: 'amount',
      label: 'Amount',
      objectMetadataId: 'company',
      isActive: true,
      type: FieldMetadataType.NUMBER,
    },
    'field-owner': {
      id: OWNER_FIELD_ID,
      name: 'owner',
      label: 'Owner',
      objectMetadataId: 'company',
      isActive: true,
      type: FieldMetadataType.RELATION,
      relationTargetObjectMetadataId: PERSON_OBJECT_ID,
    },
    'field-person-address': {
      id: PERSON_ADDRESS_FIELD_ID,
      name: 'address',
      label: 'Address',
      objectMetadataId: PERSON_OBJECT_ID,
      isActive: true,
      type: FieldMetadataType.ADDRESS,
    },
  },
  universalIdentifierById: {
    [AGG_FIELD_ID]: 'field-amount',
    [OWNER_FIELD_ID]: 'field-owner',
    [PERSON_ADDRESS_FIELD_ID]: 'field-person-address',
  },
  universalIdentifiersByApplicationId: {},
};

describe('get_dashboard tool', () => {
  it('counts widgets across tabs and resolves their objects and fields when available', async () => {
    const dashboard = {
      id: 'dashboard-1',
      title: 'Test Dashboard',
      pageLayoutId: 'layout-1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const pageLayout = {
      id: 'layout-1',
      name: 'Layout',
      tabs: [
        {
          id: 'tab-1',
          title: 'Tab',
          isActive: true,
          position: 0,
          widgets: [
            {
              id: 'widget-1',
              title: 'Widget',
              type: 'GRAPH',
              position: {
                layoutMode: PageLayoutTabLayoutMode.GRID,
                row: 0,
                column: 0,
                rowSpan: 4,
                columnSpan: 4,
              },
              objectMetadataId: 'company',
              configuration: {
                configurationType: WidgetConfigurationType.BAR_CHART,
                aggregateFieldMetadataId: AGG_FIELD_ID,
                aggregateOperation: 'COUNT',
                primaryAxisGroupByFieldMetadataId: OWNER_FIELD_ID,
                primaryAxisGroupBySubFieldName: 'address.addressCity',
                layout: 'VERTICAL',
              },
            },
            {
              id: 'widget-2',
              title: 'Widget 2',
              type: 'GRAPH',
              position: {
                layoutMode: PageLayoutTabLayoutMode.GRID,
                row: 4,
                column: 0,
                rowSpan: 4,
                columnSpan: 4,
              },
              objectMetadataId: 'company',
              configuration: {
                configurationType: WidgetConfigurationType.BAR_CHART,
                aggregateFieldMetadataId: 'missing-field',
                aggregateOperation: 'COUNT',
                primaryAxisGroupByFieldMetadataId: 'missing-groupby',
                layout: 'VERTICAL',
              },
            },
          ],
        },
        {
          id: 'tab-2',
          title: 'Details',
          isActive: true,
          position: 1,
          widgets: [
            {
              id: 'widget-3',
              title: 'Table',
              type: 'RECORD_TABLE',
              objectMetadataId: PERSON_OBJECT_ID,
              configuration: {
                configurationType: WidgetConfigurationType.RECORD_TABLE,
                viewId: 'view-1',
              },
            },
            {
              id: 'widget-4',
              title: 'Info',
              type: 'IFRAME',
              objectMetadataId: null,
              configuration: {
                configurationType: WidgetConfigurationType.IFRAME,
                url: 'https://example.com',
              },
            },
          ],
        },
      ],
    };

    const deps = {
      pageLayoutService: {
        findByIdOrThrow: jest.fn().mockResolvedValue(pageLayout),
      },
      workspaceOrmManager: {
        executeInWorkspaceContext: jest
          .fn()
          .mockImplementation(async (fn) => fn()),
        getRepository: jest.fn().mockReturnValue({
          findOne: jest.fn().mockResolvedValue(dashboard),
        }),
      },
      flatEntityMapsCacheService: {
        getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
          flatFieldMetadataMaps,
          flatObjectMetadataMaps: {
            byUniversalIdentifier: {
              'object-company': { nameSingular: 'company' },
              'object-person': { nameSingular: 'person' },
            },
            universalIdentifierById: {
              company: 'object-company',
              [PERSON_OBJECT_ID]: 'object-person',
            },
          },
        }),
      },
    };

    const tool = new GetDashboardTool(
      deps.pageLayoutService as never,
      deps.workspaceOrmManager as never,
      deps.flatEntityMapsCacheService as never,
    );

    const result = await tool.execute({
      input: { id: dashboard.id },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result.result).toHaveProperty('widgetSummary', [
      {
        tab: 'Tab',
        widgets: [
          { title: 'Widget', type: 'GRAPH', objectName: 'company' },
          { title: 'Widget 2', type: 'GRAPH', objectName: 'company' },
        ],
      },
      {
        tab: 'Details',
        widgets: [
          { title: 'Table', type: 'RECORD_TABLE', objectName: 'person' },
          { title: 'Info', type: 'IFRAME', objectName: undefined },
        ],
      },
    ]);
    expect(result).toMatchObject({
      success: true,
      result: {
        dashboard: { widgetCount: 4 },
        layout: {
          tabs: [
            {
              isActive: true,
              widgets: [
                {
                  id: 'widget-1',
                  objectName: 'company',
                  configuration: {
                    _resolved: {
                      aggregateField: {
                        fieldType: FieldMetadataType.NUMBER,
                        fieldLabel: 'Amount',
                      },
                      primaryAxisGroupBy: {
                        fullPath: 'owner.address.addressCity',
                        subFieldLabel: 'Address City',
                      },
                    },
                  },
                },
                {
                  id: 'widget-2',
                  objectName: 'company',
                  configuration: { _resolved: undefined },
                },
              ],
            },
            {
              widgets: [
                {
                  id: 'widget-3',
                  objectName: 'person',
                  configuration: { viewId: 'view-1' },
                },
                {
                  id: 'widget-4',
                  objectName: undefined,
                  objectMetadataId: null,
                },
              ],
            },
          ],
        },
      },
    });
  });
});
