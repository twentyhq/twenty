import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  FieldMetadataType,
  PageLayoutTabLayoutMode,
} from 'twenty-shared/types';

import { Test } from '@nestjs/testing';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PageLayoutFilterService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter.service';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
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
  it('adds resolved fields to configuration', async () => {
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
      ],
    };

    const filters = [
      {
        id: 'filter-1',
        label: 'Owner',
        type: 'RELATION',
        position: 0,
        icon: null,
        fieldMetadataId: OWNER_FIELD_ID,
        targetObjectMetadataId: PERSON_OBJECT_ID,
        defaultValue: null,
        bindings: [
          {
            id: 'binding-1',
            pageLayoutWidgetId: 'widget-1',
            fieldMetadataId: OWNER_FIELD_ID,
            relationTargetFieldMetadataId: null,
            subFieldName: null,
          },
        ],
      },
    ];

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
        }),
      },
      pageLayoutFilterService: {
        findByPageLayout: jest.fn().mockResolvedValue(filters),
      },
    };

    const module = await Test.createTestingModule({
      providers: [
        GetDashboardTool,
        { provide: PageLayoutService, useValue: deps.pageLayoutService },
        { provide: WorkspaceOrmManager, useValue: deps.workspaceOrmManager },
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: deps.flatEntityMapsCacheService,
        },
        {
          provide: PageLayoutFilterService,
          useValue: deps.pageLayoutFilterService,
        },
      ],
    }).compile();
    const tool = module.get(GetDashboardTool);

    const result = await tool.execute({
      input: { id: dashboard.id },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result).toMatchObject({
      result: { layout: { tabs: [{ isActive: true }], filters } },
    });
    expect(result.success).toBe(true);
    const widgets =
      (
        result.result as
          | {
              layout?: { tabs?: { widgets?: { configuration?: unknown }[] }[] };
            }
          | undefined
      )?.layout?.tabs?.[0]?.widgets ?? [];

    const configuration = widgets[0]?.configuration as
      | {
          _resolved?: {
            aggregateField?: { fieldLabel?: string };
            primaryAxisGroupBy?: { fullPath?: string; subFieldLabel?: string };
          };
        }
      | undefined;

    expect(configuration?._resolved?.aggregateField?.fieldLabel).toBe('Amount');
    expect(configuration?._resolved?.primaryAxisGroupBy?.fullPath).toBe(
      'owner.address.addressCity',
    );
    expect(configuration?._resolved?.primaryAxisGroupBy?.subFieldLabel).toBe(
      'Address City',
    );

    const missingResolved = (
      widgets[1]?.configuration as { _resolved?: unknown } | undefined
    )?._resolved;

    expect(missingResolved).toBeUndefined();
  });
});
