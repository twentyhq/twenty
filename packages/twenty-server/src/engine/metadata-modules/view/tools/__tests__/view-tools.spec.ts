import { Test, type TestingModule } from '@nestjs/testing';

import { PermissionFlagType } from 'twenty-shared/constants';
import {
  FieldActorSource,
  FieldMetadataType,
  OrderByDirection,
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-shared/types';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { ViewFilterService } from 'src/engine/metadata-modules/view-filter/services/view-filter.service';
import { ViewSortService } from 'src/engine/metadata-modules/view-sort/services/view-sort.service';
import { CreateViewSortsTool } from 'src/engine/metadata-modules/view-sort/tools/create-view-sorts.tool';
import { UpdateViewSortTool } from 'src/engine/metadata-modules/view-sort/tools/update-view-sort.tool';
import { CompleteViewUpsertService } from 'src/engine/metadata-modules/view/tools/services/complete-view-upsert.service';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { CreateViewTool } from 'src/engine/metadata-modules/view/tools/create-view.tool';
import { DeleteViewTool } from 'src/engine/metadata-modules/view/tools/delete-view.tool';
import { GetViewTool } from 'src/engine/metadata-modules/view/tools/get-view.tool';
import { GetViewQueryParametersTool } from 'src/engine/metadata-modules/view/tools/get-view-query-parameters.tool';
import { ListViewsTool } from 'src/engine/metadata-modules/view/tools/list-views.tool';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { UpdateViewTool } from 'src/engine/metadata-modules/view/tools/update-view.tool';
import { UpsertCompleteViewTool } from 'src/engine/metadata-modules/view/tools/upsert-complete-view.tool';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { ViewEntityLookupService } from 'src/engine/metadata-modules/view/services/view-entity-lookup.service';

describe('View tools', () => {
  let testingModule: TestingModule;
  let viewService: jest.Mocked<ViewService>;
  let completeViewUpsertService: jest.Mocked<CompleteViewUpsertService>;
  let viewFieldService: jest.Mocked<ViewFieldService>;
  let viewSortService: jest.Mocked<ViewSortService>;
  let viewQueryParamsService: jest.Mocked<ViewQueryParamsService>;
  let settingPermissionsService: jest.Mocked<SettingPermissionsService>;

  const mockWorkspaceId = 'workspace-id';
  const mockUserWorkspaceId = 'user-workspace-id';
  const mockViewId = 'c1f4b2a0-7d3e-4a8b-9c1d-2e3f4a5b6c7d';
  const mockOtherUsersViewId = 'b8c1d9e7-4f0a-4b2c-9d3e-0f1a2b3c4d5e';
  const mockViewSortId = 'a7b0c8d6-3e9f-4a1b-8c2d-9e0f1a2b3c4d';
  const mockObjectMetadataId = 'object-metadata-id';
  const mockObjectNameSingular = 'company';
  const mockCalendarFieldMetadataId = 'f4c7e5d3-0a6b-4dbe-af4a-5b6c7d8e9fa0';
  const mockCalendarEndFieldMetadataId = 'a5d8f6e4-1b7c-4ecf-b05b-6c7d8e9fa0b1';

  const mockNameFieldMetadataId = 'd2a5c3b1-8e4f-4b9c-8d2e-3f4a5b6c7d8e';
  const mockStageFieldMetadataId = 'e3b6d4c2-9f5a-4cad-9e3f-4a5b6c7d8e9f';

  const mockFlatFieldMetadataMaps = {
    byUniversalIdentifier: {
      'field-universal-id': {
        id: mockCalendarFieldMetadataId,
        name: 'dueAt',
        type: FieldMetadataType.DATE_TIME,
        objectMetadataId: mockObjectMetadataId,
        universalIdentifier: 'field-universal-id',
      },
      'end-field-universal-id': {
        id: mockCalendarEndFieldMetadataId,
        name: 'endsAt',
        type: FieldMetadataType.DATE_TIME,
        objectMetadataId: mockObjectMetadataId,
        universalIdentifier: 'end-field-universal-id',
      },
      'name-field-universal-id': {
        id: mockNameFieldMetadataId,
        name: 'name',
        type: FieldMetadataType.TEXT,
        objectMetadataId: mockObjectMetadataId,
        universalIdentifier: 'name-field-universal-id',
      },
      'stage-field-universal-id': {
        id: mockStageFieldMetadataId,
        name: 'stage',
        type: FieldMetadataType.SELECT,
        objectMetadataId: mockObjectMetadataId,
        universalIdentifier: 'stage-field-universal-id',
      },
    },
    universalIdentifierById: {
      [mockCalendarFieldMetadataId]: 'field-universal-id',
      [mockCalendarEndFieldMetadataId]: 'end-field-universal-id',
      [mockNameFieldMetadataId]: 'name-field-universal-id',
      [mockStageFieldMetadataId]: 'stage-field-universal-id',
    },
  };

  const mockFlatViewSortMaps = {
    byUniversalIdentifier: {
      'view-sort-universal-id': {
        id: mockViewSortId,
        viewId: mockViewId,
        universalIdentifier: 'view-sort-universal-id',
      },
    },
    universalIdentifierById: {
      [mockViewSortId]: 'view-sort-universal-id',
    },
    universalIdentifiersByApplicationId: {},
  };

  const mockView = {
    id: mockViewId,
    name: 'All Companies',
    objectMetadataId: mockObjectMetadataId,
    type: ViewType.TABLE,
    icon: 'IconBuilding',
    isPrivate: false,
    position: 0,
    createdByUserWorkspaceId: mockUserWorkspaceId,
  };

  const mockFlatObjectMetadataMaps = {
    byUniversalIdentifier: {
      'object-universal-id': {
        id: mockObjectMetadataId,
        nameSingular: mockObjectNameSingular,
        namePlural: 'companies',
        labelSingular: 'Company',
        labelPlural: 'Companies',
        universalIdentifier: 'object-universal-id',
      },
    },
    universalIdentifierById: {
      [mockObjectMetadataId]: 'object-universal-id',
    },
    universalIdentifiersByApplicationId: {},
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListViewsTool,
        GetViewTool,
        GetViewQueryParametersTool,
        UpsertCompleteViewTool,
        CreateViewTool,
        UpdateViewTool,
        DeleteViewTool,
        CreateViewSortsTool,
        UpdateViewSortTool,
        ViewAccessService,
        ViewEntityLookupService,
        ViewToolIdentifierService,
        {
          provide: SettingPermissionsService,
          useValue: { hasPermissionFlag: jest.fn().mockResolvedValue(true) },
        },
        {
          provide: ViewService,
          useValue: {
            findByWorkspaceId: jest.fn(),
            findByObjectMetadataId: jest.fn(),
            findById: jest.fn(),
            findByIdWithRelations: jest.fn(),
            findByIdWithRelationsVisibleToCallerOrThrow: jest.fn(),
            createOne: jest.fn(),
            updateOne: jest.fn(),
            deleteOne: jest.fn(),
          },
        },
        {
          provide: CompleteViewUpsertService,
          useValue: {
            upsertCompleteView: jest.fn(),
          },
        },
        {
          provide: ViewFieldService,
          useValue: {
            createMany: jest.fn().mockResolvedValue([]),
            findByViewId: jest.fn().mockResolvedValue([]),
            deleteOne: jest.fn(),
          },
        },
        {
          provide: ViewFilterService,
          useValue: {
            createOne: jest.fn(),
            findByViewId: jest.fn().mockResolvedValue([]),
            deleteOne: jest.fn(),
          },
        },
        {
          provide: ViewSortService,
          useValue: {
            createOne: jest.fn(),
            updateOne: jest.fn(),
            findByViewId: jest.fn().mockResolvedValue([]),
            deleteOne: jest.fn(),
          },
        },
        {
          provide: ViewQueryParamsService,
          useValue: {
            resolveViewToQueryParams: jest.fn(),
          },
        },
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: {
            getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
              flatObjectMetadataMaps: mockFlatObjectMetadataMaps,
              flatFieldMetadataMaps: mockFlatFieldMetadataMaps,
              flatViewSortMaps: mockFlatViewSortMaps,
            }),
          },
        },
      ],
    }).compile();

    testingModule = module;
    viewService = module.get(ViewService);
    completeViewUpsertService = module.get(CompleteViewUpsertService);
    viewFieldService = module.get(ViewFieldService);
    viewSortService = module.get(ViewSortService);
    viewQueryParamsService = module.get(ViewQueryParamsService);
    settingPermissionsService = module.get(SettingPermissionsService);
  });

  // Parses like the registry does, so schema defaults reach execute
  const toToolExecutor = ({
    tool,
    context,
  }: {
    tool: BaseTool;
    context: ToolContext;
  }) => ({
    execute: async (input: unknown) =>
      tool.execute({
        input: await tool.inputSchema.parseAsync(input),
        context,
      }),
  });

  const buildViewTools = ({
    workspaceId,
    userWorkspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    userWorkspaceId?: string;
    workspaceMemberId?: string;
  }) => {
    const context: ToolContext = {
      workspaceId,
      userWorkspaceId,
      authContext: {
        type: 'user',
        userSessionVariant: 'standard',
        workspace: { id: workspaceId },
        userWorkspaceId,
      } as UserWorkspaceAuthContext,
      actorMetadata: workspaceMemberId
        ? {
            source: FieldActorSource.MANUAL,
            workspaceMemberId,
            name: 'Member',
            context: {},
          }
        : undefined,
    };

    return {
      list_views: toToolExecutor({
        tool: testingModule.get(ListViewsTool),
        context,
      }),
      get_view: toToolExecutor({
        tool: testingModule.get(GetViewTool),
        context,
      }),
      get_view_query_parameters: toToolExecutor({
        tool: testingModule.get(GetViewQueryParametersTool),
        context,
      }),
      upsert_complete_view: toToolExecutor({
        tool: testingModule.get(UpsertCompleteViewTool),
        context,
      }),
      create_view: toToolExecutor({
        tool: testingModule.get(CreateViewTool),
        context,
      }),
      update_view: toToolExecutor({
        tool: testingModule.get(UpdateViewTool),
        context,
      }),
      delete_view: toToolExecutor({
        tool: testingModule.get(DeleteViewTool),
        context,
      }),
      create_view_sorts: toToolExecutor({
        tool: testingModule.get(CreateViewSortsTool),
        context,
      }),
      update_view_sort: toToolExecutor({
        tool: testingModule.get(UpdateViewSortTool),
        context,
      }),
    };
  };

  describe('read tools', () => {
    describe('list_views tool', () => {
      it('should return all views when no objectName filter', async () => {
        const mockViews = [mockView];

        viewService.findByWorkspaceId.mockResolvedValue(mockViews as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.list_views.execute({
          limit: 50,
        });

        expect(viewService.findByWorkspaceId).toHaveBeenCalledWith(
          mockWorkspaceId,
        );
        expect(result).toEqual({
          views: [
            {
              id: mockViewId,
              name: 'All Companies',
              objectMetadataId: mockObjectMetadataId,
              type: ViewType.TABLE,
              icon: 'IconBuilding',
              isPrivate: false,
              position: 0,
            },
          ],
        });
      });

      it('should filter views by objectName', async () => {
        const mockViews = [mockView];

        viewService.findByObjectMetadataId.mockResolvedValue(mockViews as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.list_views.execute({
          objectName: mockObjectNameSingular,
          limit: 50,
        });

        expect(viewService.findByObjectMetadataId).toHaveBeenCalledWith(
          mockWorkspaceId,
          mockObjectMetadataId,
        );
        expect(result).toHaveProperty('views.length', 1);
      });

      it('should respect limit parameter', async () => {
        const mockViews = [
          { ...mockView, id: 'view-1' },
          { ...mockView, id: 'view-2' },
          { ...mockView, id: 'view-3' },
        ];

        viewService.findByWorkspaceId.mockResolvedValue(mockViews as any);

        const tools = buildViewTools({ workspaceId: mockWorkspaceId });

        const { result } = await tools.list_views.execute({
          limit: 2,
        });

        expect(result).toHaveProperty('views.length', 2);
      });
    });

    describe('get_view tool', () => {
      it('should return the view in the shape upsert_complete_view takes', async () => {
        viewService.findByIdWithRelationsVisibleToCallerOrThrow.mockResolvedValue(
          {
            ...mockView,
            type: ViewType.KANBAN,
            mainGroupByFieldMetadataId: mockStageFieldMetadataId,
            calendarLayout: null,
            viewFields: [
              {
                fieldMetadataId: mockStageFieldMetadataId,
                isVisible: true,
                size: 120,
                position: 1,
                isCanonical: true,
                aggregateOperation: null,
                label: null,
              },
              {
                fieldMetadataId: mockNameFieldMetadataId,
                isVisible: true,
                size: 200,
                position: 0,
                isCanonical: true,
                aggregateOperation: 'COUNT',
                label: 'Company',
              },
              {
                fieldMetadataId: mockNameFieldMetadataId,
                isVisible: true,
                size: 100,
                position: 2,
                isCanonical: false,
              },
            ],
            viewFilterGroups: [
              {
                id: 'filter-group-id',
                logicalOperator: ViewFilterGroupLogicalOperator.OR,
                parentViewFilterGroupId: null,
              },
            ],
            viewFilters: [
              {
                fieldMetadataId: mockNameFieldMetadataId,
                operand: ViewFilterOperand.CONTAINS,
                value: 'acme',
                subFieldName: null,
                viewFilterGroupId: 'filter-group-id',
              },
            ],
            viewSorts: [
              {
                fieldMetadataId: mockNameFieldMetadataId,
                direction: ViewSortDirection.DESC,
                subFieldName: null,
              },
            ],
            viewGroups: [
              { fieldValue: 'WON', isVisible: false, position: 1 },
              { fieldValue: 'NEW', isVisible: true, position: 0 },
            ],
          } as any,
        );

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.get_view.execute({ id: mockViewId });

        expect(result).toEqual({
          id: mockViewId,
          objectName: mockObjectNameSingular,
          name: 'All Companies',
          icon: 'IconBuilding',
          type: ViewType.KANBAN,
          isPrivate: false,
          mainGroupByFieldName: 'stage',
          fields: [
            {
              fieldName: 'name',
              isVisible: true,
              size: 200,
              aggregateOperation: 'COUNT',
              label: 'Company',
            },
            { fieldName: 'stage', isVisible: true, size: 120 },
          ],
          filterGroups: [{ id: 'filter-group-id', logicalOperator: 'OR' }],
          filters: [
            {
              fieldName: 'name',
              operand: 'CONTAINS',
              value: 'acme',
              filterGroupId: 'filter-group-id',
            },
          ],
          sorts: [{ fieldName: 'name', direction: 'DESC' }],
          viewGroups: [
            { fieldValue: 'NEW', isVisible: true },
            { fieldValue: 'WON', isVisible: false },
          ],
        });
        expect(
          testingModule
            .get(UpsertCompleteViewTool)
            .inputSchema.safeParse(result).success,
        ).toBe(true);
      });
    });

    describe('get-view-query-parameters tool', () => {
      it('should return query parameters for a view', async () => {
        const mockQueryParams = {
          objectNameSingular: 'company',
          filter: { name: { ilike: '%Acme%' } },
          orderBy: [{ name: OrderByDirection.AscNullsFirst }],
          viewName: 'All Companies',
          viewType: ViewType.TABLE,
        };

        viewQueryParamsService.resolveViewToQueryParams.mockResolvedValue(
          mockQueryParams,
        );

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
          workspaceMemberId: 'workspace-member-id',
        });

        const { result } = await tools.get_view_query_parameters.execute({
          viewId: mockViewId,
        });

        expect(
          viewQueryParamsService.resolveViewToQueryParams,
        ).toHaveBeenCalledWith({
          viewId: mockViewId,
          workspaceId: mockWorkspaceId,
          currentWorkspaceMemberId: 'workspace-member-id',
        });
        expect(result).toEqual(mockQueryParams);
      });
    });
  });

  describe('write tools', () => {
    describe('create_view tool', () => {
      it('should create a new view', async () => {
        const createdView = {
          id: 'new-view-id',
          name: 'New View',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
        };

        viewService.createOne.mockResolvedValue(createdView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.create_view.execute({
          name: 'New View',
          objectName: mockObjectNameSingular,
          icon: 'IconTable',
        });

        expect(viewService.createOne).toHaveBeenCalledWith({
          createViewInput: {
            name: 'New View',
            objectMetadataId: mockObjectMetadataId,
            icon: 'IconTable',
            type: ViewType.TABLE,
            isPrivate: false,
          },
          workspaceId: mockWorkspaceId,
          authContext: expect.objectContaining({ type: 'user' }),
        });
        expect(result).toEqual({
          id: 'new-view-id',
          name: 'New View',
          objectName: mockObjectNameSingular,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
        });
      });

      it('should create view fields when fieldNames is provided', async () => {
        const createdView = {
          id: 'new-view-id',
          name: 'Kanban View',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.KANBAN,
          icon: 'IconLayoutKanban',
          isPrivate: false,
        };

        viewService.createOne.mockResolvedValue(createdView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.create_view.execute({
          name: 'Kanban View',
          objectName: mockObjectNameSingular,
          icon: 'IconLayoutKanban',
          type: ViewType.KANBAN,
          mainGroupByFieldName: 'stage',
          fieldNames: ['name', 'stage'],
        });

        expect(viewFieldService.createMany).toHaveBeenCalledWith({
          createViewFieldInputs: [
            {
              viewId: 'new-view-id',
              fieldMetadataId: mockNameFieldMetadataId,
              isVisible: true,
              size: 150,
              position: 0,
            },
            {
              viewId: 'new-view-id',
              fieldMetadataId: mockStageFieldMetadataId,
              isVisible: true,
              size: 150,
              position: 1,
            },
          ],
          workspaceId: mockWorkspaceId,
          authContext: expect.objectContaining({ type: 'user' }),
        });
      });

      it('should throw when KANBAN view missing mainGroupByFieldName', async () => {
        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.create_view.execute({
            name: 'Kanban View',
            objectName: mockObjectNameSingular,
            type: ViewType.KANBAN,
          }),
        ).rejects.toThrow('KANBAN views require mainGroupByFieldName');
      });

      it('should throw when CALENDAR view missing calendarFieldName', async () => {
        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.create_view.execute({
            name: 'Calendar View',
            objectName: mockObjectNameSingular,
            type: ViewType.CALENDAR,
            calendarLayout: ViewCalendarLayout.WEEK,
          }),
        ).rejects.toThrow('CALENDAR views require calendarFieldName');
      });

      it('should throw when CALENDAR view missing calendarLayout', async () => {
        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.create_view.execute({
            name: 'Calendar View',
            objectName: mockObjectNameSingular,
            type: ViewType.CALENDAR,
            calendarFieldName: 'dueAt',
          }),
        ).rejects.toThrow('CALENDAR views require calendarLayout');
      });

      it('should not create view fields when fieldNames is not provided', async () => {
        const createdView = {
          id: 'new-view-id',
          name: 'New View',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
        };

        viewService.createOne.mockResolvedValue(createdView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.create_view.execute({
          name: 'New View',
          objectName: mockObjectNameSingular,
          icon: 'IconTable',
        });

        expect(viewFieldService.createMany).not.toHaveBeenCalled();
      });

      it('should create a calendar view with layout and field', async () => {
        const createdView = {
          id: 'new-calendar-view-id',
          name: 'Calendar View',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.CALENDAR,
          icon: 'IconCalendar',
          isPrivate: false,
        };

        viewService.createOne.mockResolvedValue(createdView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.create_view.execute({
          name: 'Calendar View',
          objectName: mockObjectNameSingular,
          icon: 'IconCalendar',
          type: ViewType.CALENDAR,
          calendarLayout: ViewCalendarLayout.WEEK,
          calendarFieldName: 'dueAt',
        });

        expect(viewService.createOne).toHaveBeenCalledWith({
          createViewInput: {
            name: 'Calendar View',
            objectMetadataId: mockObjectMetadataId,
            icon: 'IconCalendar',
            type: ViewType.CALENDAR,
            isPrivate: false,
            calendarLayout: ViewCalendarLayout.WEEK,
            calendarFieldMetadataId: mockCalendarFieldMetadataId,
          },
          workspaceId: mockWorkspaceId,
          authContext: expect.objectContaining({ type: 'user' }),
        });
        expect(result).toEqual({
          id: 'new-calendar-view-id',
          name: 'Calendar View',
          objectName: mockObjectNameSingular,
          type: ViewType.CALENDAR,
          icon: 'IconCalendar',
          isPrivate: false,
        });
      });

      it('should reject creating a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.create_view.execute({
            name: 'New View',
            objectName: mockObjectNameSingular,
          }),
        ).rejects.toThrow(
          'You do not have permission to create workspace-level views',
        );
        expect(
          settingPermissionsService.hasPermissionFlag,
        ).toHaveBeenCalledTimes(1);
        expect(
          settingPermissionsService.hasPermissionFlag,
        ).toHaveBeenCalledWith({
          authContext: expect.objectContaining({ type: 'user' }),
          permissionFlag: PermissionFlagType.VIEWS,
        });
        expect(viewService.createOne).not.toHaveBeenCalled();
      });

      it('should create an unlisted view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        viewService.createOne.mockResolvedValue({
          id: 'new-view-id',
          name: 'My View',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconList',
          isPrivate: true,
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.create_view.execute({
          name: 'My View',
          objectName: mockObjectNameSingular,
          isPrivate: true,
        });

        expect(viewService.createOne).toHaveBeenCalledTimes(1);
        expect(viewService.createOne).toHaveBeenCalledWith(
          expect.objectContaining({
            authContext: expect.objectContaining({ type: 'user' }),
          }),
        );
      });

      it('should reject creating an unlisted view without a user', async () => {
        const tools = buildViewTools({ workspaceId: mockWorkspaceId });

        await expect(
          tools.create_view.execute({
            name: 'My View',
            objectName: mockObjectNameSingular,
            isPrivate: true,
          }),
        ).rejects.toThrow(
          'You do not have permission to create workspace-level views',
        );
        expect(viewService.createOne).not.toHaveBeenCalled();
      });
    });

    describe('update-view tool', () => {
      it('should update a workspace view', async () => {
        const existingView = {
          ...mockView,
          isPrivate: false,
        };
        const updatedView = {
          ...existingView,
          name: 'Updated Name',
        };

        viewService.findById.mockResolvedValue(existingView as any);
        viewService.updateOne.mockResolvedValue(updatedView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.update_view.execute({
          id: mockViewId,
          name: 'Updated Name',
        });

        expect(viewService.updateOne).toHaveBeenCalled();
        expect(result).toMatchObject({ name: 'Updated Name' });
      });

      it('should allow updating own unlisted view', async () => {
        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: mockUserWorkspaceId,
        };
        const updatedView = {
          ...existingView,
          name: 'Updated Name',
        };

        viewService.findById.mockResolvedValue(existingView as any);
        viewService.updateOne.mockResolvedValue(updatedView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.update_view.execute({
          id: mockViewId,
          name: 'Updated Name',
        });

        expect(result).toMatchObject({ name: 'Updated Name' });
      });

      it('should reject updating a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        viewService.findById.mockResolvedValue(mockView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.update_view.execute({
            id: mockViewId,
            name: 'Updated Name',
          }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(viewService.updateOne).not.toHaveBeenCalled();
      });

      it('should allow updating own unlisted view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: mockUserWorkspaceId,
        };

        viewService.findById.mockResolvedValue(existingView as any);
        viewService.updateOne.mockResolvedValue({
          ...existingView,
          name: 'Updated Name',
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.update_view.execute({
          id: mockViewId,
          name: 'Updated Name',
        });

        expect(result).toMatchObject({ name: 'Updated Name' });
      });

      it('should treat another users unlisted view as missing for a Views holder', async () => {
        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        };

        viewService.findById.mockResolvedValue(existingView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.update_view.execute({
            id: mockViewId,
            name: 'Updated Name',
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
        expect(viewService.updateOne).not.toHaveBeenCalled();
      });

      it('should treat another users unlisted view as missing without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        };

        viewService.findById.mockResolvedValue(existingView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.update_view.execute({
            id: mockViewId,
            name: 'Updated Name',
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
      });

      it('should throw error when view not found', async () => {
        viewService.findById.mockResolvedValue(null);

        const tools = buildViewTools({ workspaceId: mockWorkspaceId });

        await expect(
          tools.update_view.execute({
            id: 'b6e9a7f5-2c8d-4fd0-8c6c-7d8e9fa0b1c2',
            name: 'Updated Name',
          }),
        ).rejects.toThrow(
          'View with id b6e9a7f5-2c8d-4fd0-8c6c-7d8e9fa0b1c2 not found',
        );
      });
    });

    describe('upsert_complete_view tool', () => {
      it('should create a view with fields, filters, and sorts referenced by name in a single upsert call', async () => {
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          id: 'new-view-id',
          name: 'Pipeline',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
          viewFields: [{}, {}],
          viewFilters: [{}],
          viewSorts: [{}],
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.upsert_complete_view.execute({
          objectName: mockObjectNameSingular,
          name: 'Pipeline',
          type: ViewType.TABLE,
          fields: [{ fieldName: 'name' }, { fieldName: 'stage' }],
          filters: [{ fieldName: 'stage', operand: 'IS_NOT', value: ['WON'] }],
          sorts: [{ fieldName: 'name', direction: 'DESC' }],
        });

        expect(viewService.createOne).not.toHaveBeenCalled();
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            workspaceId: mockWorkspaceId,
            authContext: expect.objectContaining({ type: 'user' }),
            existingViewId: undefined,
            objectMetadataId: mockObjectMetadataId,
            name: 'Pipeline',
            type: ViewType.TABLE,
            fields: [
              { fieldMetadataId: mockNameFieldMetadataId },
              { fieldMetadataId: mockStageFieldMetadataId },
            ],
            filters: [
              {
                fieldMetadataId: mockStageFieldMetadataId,
                operand: 'IS_NOT',
                value: ['WON'],
                subFieldName: undefined,
              },
            ],
            sorts: [
              { fieldMetadataId: mockNameFieldMetadataId, direction: 'DESC' },
            ],
          }),
        );
        expect(result).toEqual({
          id: 'new-view-id',
          name: 'Pipeline',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
          fieldCount: 2,
          filterCount: 1,
          filterGroupCount: 0,
          sortCount: 1,
          visibleViewGroupCount: 0,
        });
      });

      it('should accept a field referenced by fieldMetadataId without name resolution', async () => {
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          id: 'new-view-id',
          name: 'By Id',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
          viewFields: [{}],
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.upsert_complete_view.execute({
          objectName: mockObjectNameSingular,
          name: 'By Id',
          fields: [{ fieldMetadataId: mockStageFieldMetadataId }],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            fields: [{ fieldMetadataId: mockStageFieldMetadataId }],
          }),
        );
      });

      it('should require objectName when creating', async () => {
        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.upsert_complete_view.execute({
            name: 'Missing object',
            fields: [{ fieldName: 'name' }],
          }),
        ).rejects.toThrow('objectName is required');
      });

      it('should delegate filter replacement to upsertCompleteView when updating', async () => {
        const existingView = {
          ...mockView,
          isPrivate: false,
        };

        viewService.findById.mockResolvedValue(existingView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...existingView,
          viewFilters: [{}],
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.upsert_complete_view.execute({
          id: mockViewId,
          filters: [{ fieldName: 'stage', operand: 'IS', value: ['WON'] }],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            objectMetadataId: mockObjectMetadataId,
            filters: [
              {
                fieldMetadataId: mockStageFieldMetadataId,
                operand: 'IS',
                value: ['WON'],
                subFieldName: undefined,
              },
            ],
          }),
        );
        expect(viewService.createOne).not.toHaveBeenCalled();
      });

      it('should resolve and update the calendar end field on an existing view', async () => {
        const existingView = {
          ...mockView,
          type: ViewType.CALENDAR,
          isPrivate: false,
        };

        viewService.findById.mockResolvedValue(existingView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...existingView,
          calendarEndFieldMetadataId: mockCalendarEndFieldMetadataId,
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.upsert_complete_view.execute({
          id: mockViewId,
          calendarEndFieldName: 'endsAt',
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            objectMetadataId: mockObjectMetadataId,
            calendarEndFieldMetadataId: mockCalendarEndFieldMetadataId,
          }),
        );
      });

      it('should pass an empty sorts array through to upsertCompleteView on update', async () => {
        const existingView = {
          ...mockView,
          isPrivate: false,
        };

        viewService.findById.mockResolvedValue(existingView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...existingView,
          viewSorts: [],
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.upsert_complete_view.execute({
          id: mockViewId,
          sorts: [],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            sorts: [],
          }),
        );
      });

      it('should resolve type and grouping changes on an existing view', async () => {
        viewService.findById.mockResolvedValue(mockView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...mockView,
          type: ViewType.KANBAN,
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await tools.upsert_complete_view.execute({
          id: mockViewId,
          type: ViewType.KANBAN,
          mainGroupByFieldName: 'stage',
          filterGroups: [{ id: 'or-1', logicalOperator: 'OR' }],
          filters: [
            {
              fieldName: 'name',
              operand: 'CONTAINS',
              value: 'acme',
              filterGroupId: 'or-1',
            },
          ],
          viewGroups: [{ fieldValue: 'WON' }],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            type: ViewType.KANBAN,
            mainGroupByFieldMetadataId: mockStageFieldMetadataId,
            filterGroups: [{ id: 'or-1', logicalOperator: 'OR' }],
            filters: [
              expect.objectContaining({
                fieldMetadataId: mockNameFieldMetadataId,
                filterGroupId: 'or-1',
              }),
            ],
            viewGroups: [{ fieldValue: 'WON', isVisible: true }],
          }),
        );
      });

      it('should refuse to change isPrivate on an existing view', async () => {
        viewService.findById.mockResolvedValue(mockView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.upsert_complete_view.execute({
            id: mockViewId,
            isPrivate: true,
          }),
        ).rejects.toThrow('isPrivate can only be set when creating a view.');
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
      });

      it('should reject creating a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.upsert_complete_view.execute({
            objectName: mockObjectNameSingular,
            name: 'Pipeline',
          }),
        ).rejects.toThrow(
          'You do not have permission to create workspace-level views',
        );
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
      });

      it('should treat another users unlisted view as missing without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        };

        viewService.findById.mockResolvedValue(existingView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.upsert_complete_view.execute({
            id: mockViewId,
            name: 'Updated',
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
      });
    });

    describe('delete-view tool', () => {
      it('should delete a workspace view', async () => {
        const existingView = {
          ...mockView,
          isPrivate: false,
        };
        const deletedView = {
          id: mockViewId,
          name: 'All Companies',
        };

        viewService.findById.mockResolvedValue(existingView as any);
        viewService.deleteOne.mockResolvedValue(deletedView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.delete_view.execute({
          id: mockViewId,
        });

        expect(viewService.deleteOne).toHaveBeenCalledWith({
          deleteViewInput: { id: mockViewId },
          workspaceId: mockWorkspaceId,
          authContext: expect.objectContaining({ type: 'user' }),
        });
        expect(result).toEqual({
          id: mockViewId,
          name: 'All Companies',
          deleted: true,
        });
      });

      it('should reject deleting a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        viewService.findById.mockResolvedValue(mockView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.delete_view.execute({
            id: mockViewId,
          }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(viewService.deleteOne).not.toHaveBeenCalled();
      });

      it('should treat another users unlisted view as missing on delete', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        };

        viewService.findById.mockResolvedValue(existingView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.delete_view.execute({
            id: mockViewId,
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
      });
    });

    describe('view sort tools', () => {
      it('should update a sort on own unlisted view', async () => {
        viewService.findById.mockResolvedValue({
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: mockUserWorkspaceId,
        } as any);
        viewSortService.updateOne.mockResolvedValue({
          id: mockViewSortId,
          viewId: mockViewId,
          direction: ViewSortDirection.DESC,
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.update_view_sort.execute({
          id: mockViewSortId,
          direction: ViewSortDirection.DESC,
        });

        expect(viewService.findById).toHaveBeenCalledTimes(1);
        expect(viewService.findById).toHaveBeenCalledWith(
          mockViewId,
          mockWorkspaceId,
        );
        expect(viewSortService.updateOne).toHaveBeenCalledTimes(1);
        expect(viewSortService.updateOne).toHaveBeenCalledWith({
          updateViewSortInput: {
            id: mockViewSortId,
            update: { direction: ViewSortDirection.DESC },
          },
          workspaceId: mockWorkspaceId,
          authContext: expect.objectContaining({ type: 'user' }),
        });
        expect(result).toMatchObject({ direction: ViewSortDirection.DESC });
      });

      it('should treat a sort on another users unlisted view as missing', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        viewService.findById.mockResolvedValue({
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.update_view_sort.execute({
            id: mockViewSortId,
            direction: ViewSortDirection.DESC,
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
        expect(viewSortService.updateOne).not.toHaveBeenCalled();
      });

      it('should reject updating a sort on a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        viewService.findById.mockResolvedValue(mockView as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.update_view_sort.execute({
            id: mockViewSortId,
            direction: ViewSortDirection.DESC,
          }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(viewSortService.updateOne).not.toHaveBeenCalled();
      });

      it('should add no sort when one of the views is another users unlisted view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        viewService.findById.mockImplementation(async (viewId) =>
          viewId === mockViewId
            ? (mockView as any)
            : ({
                ...mockView,
                id: mockOtherUsersViewId,
                isPrivate: true,
                createdByUserWorkspaceId: 'other-user-workspace-id',
              } as any),
        );

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        await expect(
          tools.create_view_sorts.execute({
            viewSorts: [
              { viewId: mockViewId, fieldMetadataId: mockNameFieldMetadataId },
              {
                viewId: mockOtherUsersViewId,
                fieldMetadataId: mockNameFieldMetadataId,
              },
            ],
          }),
        ).rejects.toThrow(`View with id ${mockOtherUsersViewId} not found`);
        expect(viewSortService.createOne).not.toHaveBeenCalled();
      });
    });
  });
});
