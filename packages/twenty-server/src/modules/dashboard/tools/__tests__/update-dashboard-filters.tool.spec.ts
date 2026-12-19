import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

import { Test } from '@nestjs/testing';
import { ViewFilterOperand } from 'twenty-shared/types';
import { type z } from 'zod';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { buildFieldByObjectIdAndNameKey } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-by-object-id-and-name-key.util';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutUpdateService } from 'src/engine/metadata-modules/page-layout/services/page-layout-update.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { updateDashboardFiltersSchema } from 'src/modules/dashboard/tools/schemas/dashboard-filter.schema';
import { UpdateDashboardFiltersTool } from 'src/modules/dashboard/tools/update-dashboard-filters.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;
const DASHBOARD_ID = '20202020-0001-4d02-bf25-6aeccf7ea419';
const PAGE_LAYOUT_ID = '20202020-0002-4d02-bf25-6aeccf7ea419';
const WIDGET_ID = '20202020-0003-4d02-bf25-6aeccf7ea419';
const EXISTING_FILTER_ID = '20202020-0004-4d02-bf25-6aeccf7ea419';
const OPPORTUNITY_OBJECT_ID = '20202020-0005-4d02-bf25-6aeccf7ea419';
const TAB_ID = '20202020-0011-4d02-bf25-6aeccf7ea419';
const COMPANY_OBJECT_ID = '20202020-0006-4d02-bf25-6aeccf7ea419';
const CLOSE_DATE_FIELD_ID = '20202020-0007-4d02-bf25-6aeccf7ea419';
const COMPANY_FIELD_ID = '20202020-0008-4d02-bf25-6aeccf7ea419';
const STAGE_FIELD_ID = '20202020-0009-4d02-bf25-6aeccf7ea419';
const COMPANY_EMPLOYEES_FIELD_ID = '20202020-0010-4d02-bf25-6aeccf7ea419';

const flatEntityMaps = <TEntity extends { id: string }>(
  entities: TEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    entities.map((entity) => [entity.id, entity]),
  ),
  universalIdentifierById: Object.fromEntries(
    entities.map((entity) => [entity.id, entity.id]),
  ),
  universalIdentifiersByApplicationId: {},
});

const buildTool = async () => {
  const updatePageLayoutFilters = jest
    .fn()
    .mockImplementation(async ({ filters }) => filters);
  const module = await Test.createTestingModule({
    providers: [
      UpdateDashboardFiltersTool,
      {
        provide: PageLayoutUpdateService,
        useValue: { updatePageLayoutFilters },
      },
      {
        provide: PageLayoutToolService,
        useValue: {
          computePageLayoutIdentifierMaps: jest.fn().mockResolvedValue({
            objectIdByName: {
              opportunity: OPPORTUNITY_OBJECT_ID,
              company: COMPANY_OBJECT_ID,
            },
            fieldIdByObjectIdAndName: new Map([
              [
                buildFieldByObjectIdAndNameKey(
                  OPPORTUNITY_OBJECT_ID,
                  'closeDate',
                ),
                CLOSE_DATE_FIELD_ID,
              ],
              [
                buildFieldByObjectIdAndNameKey(
                  OPPORTUNITY_OBJECT_ID,
                  'company',
                ),
                COMPANY_FIELD_ID,
              ],
              [
                buildFieldByObjectIdAndNameKey(OPPORTUNITY_OBJECT_ID, 'stage'),
                STAGE_FIELD_ID,
              ],
              [
                buildFieldByObjectIdAndNameKey(COMPANY_OBJECT_ID, 'employees'),
                COMPANY_EMPLOYEES_FIELD_ID,
              ],
            ]),
          }),
        },
      },
      {
        provide: WorkspaceOrmManager,
        useValue: {
          executeInWorkspaceContext: jest
            .fn()
            .mockImplementation(async (callback) => callback()),
          getRepository: jest.fn().mockReturnValue({
            findOne: jest.fn().mockResolvedValue({
              id: DASHBOARD_ID,
              title: 'Sales Overview',
              pageLayoutId: PAGE_LAYOUT_ID,
            }),
          }),
        },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatPageLayoutMaps: flatEntityMaps([{ id: PAGE_LAYOUT_ID }]),
            flatPageLayoutTabMaps: flatEntityMaps([
              { id: TAB_ID, pageLayoutId: PAGE_LAYOUT_ID },
            ]),
            flatPageLayoutWidgetMaps: flatEntityMaps([
              {
                id: WIDGET_ID,
                title: 'Pipeline by Close Date',
                pageLayoutTabId: TAB_ID,
                objectMetadataId: OPPORTUNITY_OBJECT_ID,
              },
            ]),
            flatFieldMetadataMaps: flatEntityMaps([
              {
                id: COMPANY_FIELD_ID,
                relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
              },
              { id: CLOSE_DATE_FIELD_ID },
              { id: STAGE_FIELD_ID },
            ]),
          }),
        },
      },
    ],
  }).compile();

  return {
    tool: module.get(UpdateDashboardFiltersTool),
    updatePageLayoutFilters,
  };
};

const execute = ({
  tool,
  filters,
}: {
  tool: UpdateDashboardFiltersTool;
  filters: z.input<typeof updateDashboardFiltersSchema>['filters'];
}) =>
  tool.execute({
    input: updateDashboardFiltersSchema.parse({
      dashboardId: DASHBOARD_ID,
      filters,
    }),
    context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
  });

describe('update_dashboard_filters tool', () => {
  it('resolves field and object names and sends the full list in order', async () => {
    const { tool, updatePageLayoutFilters } = await buildTool();

    const result = await execute({
      tool,
      filters: [
        {
          id: EXISTING_FILTER_ID,
          label: 'Close date',
          type: 'DATE',
          bindings: [{ widgetId: WIDGET_ID, fieldName: 'closeDate' }],
        },
        {
          label: 'Stage',
          type: 'SELECT',
          sourceObjectName: 'opportunity',
          sourceFieldName: 'stage',
          defaultValue: { operand: ViewFilterOperand.IS, value: '["NEW"]' },
          bindings: [{ widgetId: WIDGET_ID, fieldName: 'stage' }],
        },
        {
          label: 'Company size',
          type: 'NUMBER',
          bindings: [
            {
              widgetId: WIDGET_ID,
              fieldName: 'company',
              relationTargetFieldName: 'employees',
            },
          ],
        },
      ],
    });

    expect(result.success).toBe(true);

    const [{ id, filters }] = updatePageLayoutFilters.mock.calls[0];

    expect(id).toBe(PAGE_LAYOUT_ID);
    expect(filters).toMatchObject([
      {
        id: EXISTING_FILTER_ID,
        position: 0,
        fieldMetadataId: null,
        targetObjectMetadataId: null,
        bindings: [
          {
            pageLayoutWidgetId: WIDGET_ID,
            fieldMetadataId: CLOSE_DATE_FIELD_ID,
            relationTargetFieldMetadataId: null,
            subFieldName: null,
          },
        ],
      },
      {
        position: 1,
        fieldMetadataId: STAGE_FIELD_ID,
        defaultValue: { operand: ViewFilterOperand.IS, value: '["NEW"]' },
        bindings: [{ fieldMetadataId: STAGE_FIELD_ID }],
      },
      {
        position: 2,
        bindings: [
          {
            fieldMetadataId: COMPANY_FIELD_ID,
            relationTargetFieldMetadataId: COMPANY_EMPLOYEES_FIELD_ID,
          },
        ],
      },
    ]);
    expect(filters[1].id).toEqual(expect.any(String));
    expect(filters[1].id).not.toBe(filters[2].id);
  });

  it('resolves the target object of a relation filter', async () => {
    const { tool, updatePageLayoutFilters } = await buildTool();

    await execute({
      tool,
      filters: [
        {
          label: 'Company',
          type: 'RELATION',
          targetObjectName: 'company',
          bindings: [{ widgetId: WIDGET_ID, fieldName: 'company' }],
        },
      ],
    });

    expect(updatePageLayoutFilters.mock.calls[0][0].filters[0]).toMatchObject({
      targetObjectMetadataId: COMPANY_OBJECT_ID,
    });
  });

  it('reports an unknown field without writing', async () => {
    const { tool, updatePageLayoutFilters } = await buildTool();

    const result = await execute({
      tool,
      filters: [
        {
          label: 'Amount',
          type: 'NUMBER',
          bindings: [{ widgetId: WIDGET_ID, fieldName: 'amount' }],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Field "amount" not found');
    expect(updatePageLayoutFilters).not.toHaveBeenCalled();
  });

  it('lists the dashboard widgets when a widget id is unknown', async () => {
    const { tool, updatePageLayoutFilters } = await buildTool();

    const result = await execute({
      tool,
      filters: [
        {
          label: 'Close date',
          type: 'DATE',
          bindings: [
            {
              widgetId: '20202020-9999-4d02-bf25-6aeccf7ea419',
              fieldName: 'closeDate',
            },
          ],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain(
      `This dashboard's widgets: ${WIDGET_ID} (Pipeline by Close Date)`,
    );
    expect(updatePageLayoutFilters).not.toHaveBeenCalled();
  });

  it('returns the reason a binding was rejected', async () => {
    const { tool, updatePageLayoutFilters } = await buildTool();

    updatePageLayoutFilters.mockRejectedValue(
      new PageLayoutFilterException({
        message: 'Invalid page layout filter binding target',
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        userFriendlyMessage: {
          id: 'field-type',
          message: 'Choose a date field',
        },
      }),
    );

    const result = await execute({
      tool,
      filters: [
        {
          label: 'Close date',
          type: 'DATE',
          bindings: [{ widgetId: WIDGET_ID, fieldName: 'stage' }],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      'Invalid page layout filter binding target: Choose a date field',
    );
  });
});
