import { Test, type TestingModule } from '@nestjs/testing';

import {
  FieldActorSource,
  FieldMetadataType,
  OrderByDirection,
  RelationType,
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
import { CompleteViewUpsertService } from 'src/engine/metadata-modules/view/tools/services/complete-view-upsert.service';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { DeleteViewTool } from 'src/engine/metadata-modules/view/tools/delete-view.tool';
import { GetViewTool } from 'src/engine/metadata-modules/view/tools/get-view.tool';
import { GetViewQueryParametersTool } from 'src/engine/metadata-modules/view/tools/get-view-query-parameters.tool';
import { ListViewsTool } from 'src/engine/metadata-modules/view/tools/list-views.tool';
import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import { SaveViewTool } from 'src/engine/metadata-modules/view/tools/save-view.tool';
import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ViewEntityLookupService } from 'src/engine/metadata-modules/view/services/view-entity-lookup.service';

describe('View tools', () => {
  let testingModule: TestingModule;
  const canUpdateWidgetView = jest.fn();
  let viewService: jest.Mocked<ViewService>;
  let completeViewUpsertService: jest.Mocked<CompleteViewUpsertService>;
  let viewQueryParamsService: jest.Mocked<ViewQueryParamsService>;
  let settingPermissionsService: jest.Mocked<SettingPermissionsService>;

  const mockWorkspaceId = 'workspace-id';
  const mockUserWorkspaceId = 'user-workspace-id';
  const mockViewId = 'c1f4b2a0-7d3e-4a8b-9c1d-2e3f4a5b6c7d';
  const mockObjectMetadataId = 'object-metadata-id';
  const mockObjectNameSingular = 'company';
  const mockCalendarFieldMetadataId = 'f4c7e5d3-0a6b-4dbe-af4a-5b6c7d8e9fa0';
  const mockCalendarEndFieldMetadataId = 'a5d8f6e4-1b7c-4ecf-b05b-6c7d8e9fa0b1';

  const mockNameFieldMetadataId = 'd2a5c3b1-8e4f-4b9c-8d2e-3f4a5b6c7d8e';
  const mockStageFieldMetadataId = 'e3b6d4c2-9f5a-4cad-9e3f-4a5b6c7d8e9f';
  const mockPeopleFieldMetadataId = 'c7e0a8f6-3d9b-4a1c-9e2f-8a9b0c1d2e3f';
  const mockPersonObjectMetadataId = 'person-object-metadata-id';
  const mockJobTitleFieldMetadataId = 'd8f1b9a7-4e0c-4b2d-8f3a-9b0c1d2e3f4a';
  const mockAccountOwnerFieldMetadataId =
    'b9a2c0d8-5f1e-4c3b-a04b-0c1d2e3f4a5b';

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
      'people-field-universal-id': {
        id: mockPeopleFieldMetadataId,
        name: 'people',
        type: FieldMetadataType.RELATION,
        objectMetadataId: mockObjectMetadataId,
        relationTargetObjectMetadataId: mockPersonObjectMetadataId,
        universalIdentifier: 'people-field-universal-id',
      },
      'job-title-field-universal-id': {
        id: mockJobTitleFieldMetadataId,
        name: 'jobTitle',
        type: FieldMetadataType.TEXT,
        objectMetadataId: mockPersonObjectMetadataId,
        universalIdentifier: 'job-title-field-universal-id',
      },
      'account-owner-field-universal-id': {
        id: mockAccountOwnerFieldMetadataId,
        name: 'accountOwner',
        type: FieldMetadataType.RELATION,
        objectMetadataId: mockObjectMetadataId,
        settings: { relationType: RelationType.MANY_TO_ONE },
        universalIdentifier: 'account-owner-field-universal-id',
      },
    },
    universalIdentifierById: {
      [mockCalendarFieldMetadataId]: 'field-universal-id',
      [mockCalendarEndFieldMetadataId]: 'end-field-universal-id',
      [mockNameFieldMetadataId]: 'name-field-universal-id',
      [mockStageFieldMetadataId]: 'stage-field-universal-id',
      [mockPeopleFieldMetadataId]: 'people-field-universal-id',
      [mockJobTitleFieldMetadataId]: 'job-title-field-universal-id',
      [mockAccountOwnerFieldMetadataId]: 'account-owner-field-universal-id',
    },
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
    canUpdateWidgetView.mockReset().mockResolvedValue(false);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListViewsTool,
        GetViewTool,
        GetViewQueryParametersTool,
        {
          provide: PageLayoutAccessService,
          useValue: { canUpdateWidgetView },
        },
        SaveViewTool,
        DeleteViewTool,
        ViewAccessService,
        ItemAccessService,
        MetadataVisibilityService,
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest
              .fn()
              .mockResolvedValue({ featureFlagsMap: {} }),
          },
        },
        ViewEntityLookupService,
        ViewToolIdentifierService,
        ViewToolOutputService,
        {
          provide: SettingPermissionsService,
          useValue: {
            hasPermissionFlag: jest.fn().mockResolvedValue(true),
            isPermissionFlagWithinLimits: jest.fn().mockResolvedValue(true),
          },
        },
        {
          provide: ViewService,
          useValue: {
            findByWorkspaceId: jest.fn(),
            findByObjectMetadataId: jest.fn(),
            findById: jest.fn(),
            findByIdWithRelations: jest.fn(),
            findByIdWithRelationsVisibleToCallerOrThrow: jest.fn(),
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
            }),
          },
        },
      ],
    }).compile();

    testingModule = module;
    viewService = module.get(ViewService);
    completeViewUpsertService = module.get(CompleteViewUpsertService);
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
      save_view: toToolExecutor({
        tool: testingModule.get(SaveViewTool),
        context,
      }),
      delete_view: toToolExecutor({
        tool: testingModule.get(DeleteViewTool),
        context,
      }),
    };
  };

  describe('read tools', () => {
    describe('list_views tool', () => {
      it('should return all views when no objectName filter', async () => {
        const mockViews = [{ ...mockView, key: 'INDEX' }];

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
              objectName: mockObjectNameSingular,
              key: 'INDEX',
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
      it('should return the view in the shape save_view takes', async () => {
        viewService.findByIdWithRelationsVisibleToCallerOrThrow.mockResolvedValue(
          {
            ...mockView,
            type: ViewType.KANBAN,
            mainGroupByFieldMetadataId: mockStageFieldMetadataId,
            shouldHideEmptyGroups: true,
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
                fieldMetadataId: mockPeopleFieldMetadataId,
                isVisible: true,
                size: 100,
                position: 2,
                isCanonical: false,
                relationTargetFieldMetadataId: mockJobTitleFieldMetadataId,
                relationScope: {
                  filters: [
                    {
                      id: 'scope-filter-id',
                      fieldMetadataId: mockJobTitleFieldMetadataId,
                      operand: ViewFilterOperand.IS_NOT_EMPTY,
                      value: '',
                      filterGroupId: null,
                    },
                  ],
                  filterGroups: [],
                  sorts: [
                    {
                      fieldMetadataId: mockJobTitleFieldMetadataId,
                      direction: ViewSortDirection.ASC,
                    },
                  ],
                  limit: 1,
                },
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
            {
              fieldName: 'people',
              isCanonical: false,
              relationTargetFieldName: 'jobTitle',
              relationScope: {
                filters: [
                  {
                    fieldName: 'jobTitle',
                    operand: 'IS_NOT_EMPTY',
                    value: '',
                  },
                ],
                filterGroups: [],
                sorts: [{ fieldName: 'jobTitle', direction: 'ASC' }],
                limit: 1,
              },
              isVisible: true,
              size: 100,
            },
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
          shouldHideEmptyGroups: true,
          groups: [
            { fieldValue: 'NEW', isVisible: true },
            { fieldValue: 'WON', isVisible: false },
          ],
        });
        expect(
          testingModule.get(SaveViewTool).inputSchema.safeParse(result).success,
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
    describe('save_view tool: rules', () => {
      const savedView = {
        ...mockView,
        viewFields: [],
        viewFilters: [],
        viewFilterGroups: [],
        viewSorts: [],
        viewGroups: [],
      };

      const buildUserTools = () =>
        buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

      it('should throw when a KANBAN view has no mainGroupByFieldName', async () => {
        await expect(
          buildUserTools().save_view.execute({
            name: 'Kanban View',
            objectName: mockObjectNameSingular,
            type: ViewType.KANBAN,
          }),
        ).rejects.toThrow('KANBAN views require mainGroupByFieldName');
      });

      it('should throw when a CALENDAR view has no calendarFieldName', async () => {
        await expect(
          buildUserTools().save_view.execute({
            name: 'Calendar View',
            objectName: mockObjectNameSingular,
            type: ViewType.CALENDAR,
            calendarLayout: ViewCalendarLayout.WEEK,
          }),
        ).rejects.toThrow('CALENDAR views require calendarFieldName');
      });

      it('should throw when a CALENDAR view has no calendarLayout', async () => {
        await expect(
          buildUserTools().save_view.execute({
            name: 'Calendar View',
            objectName: mockObjectNameSingular,
            type: ViewType.CALENDAR,
            calendarFieldName: 'dueAt',
          }),
        ).rejects.toThrow('CALENDAR views require calendarLayout');
      });

      it('should create a calendar view with its layout and date field', async () => {
        completeViewUpsertService.upsertCompleteView.mockResolvedValue(
          savedView as any,
        );

        await buildUserTools().save_view.execute({
          name: 'Calendar View',
          objectName: mockObjectNameSingular,
          type: ViewType.CALENDAR,
          calendarLayout: ViewCalendarLayout.WEEK,
          calendarFieldName: 'dueAt',
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({
              type: ViewType.CALENDAR,
              calendarLayout: ViewCalendarLayout.WEEK,
              calendarFieldMetadataId: mockCalendarFieldMetadataId,
            }),
          }),
        );
      });

      it('should create an unlisted view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...savedView,
          isPrivate: true,
        } as any);

        await buildUserTools().save_view.execute({
          name: 'My View',
          objectName: mockObjectNameSingular,
          isPrivate: true,
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({ isPrivate: true }),
          }),
        );
      });

      it('should reject creating an unlisted view without a user', async () => {
        await expect(
          buildViewTools({ workspaceId: mockWorkspaceId }).save_view.execute({
            name: 'My View',
            objectName: mockObjectNameSingular,
            isPrivate: true,
          }),
        ).rejects.toThrow(
          'You do not have permission to create workspace-level views',
        );
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
      });

      it('should update own unlisted view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

        const existingView = {
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: mockUserWorkspaceId,
        };

        viewService.findById.mockResolvedValue(existingView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...savedView,
          ...existingView,
          name: 'Updated Name',
        } as any);

        const { result } = await buildUserTools().save_view.execute({
          id: mockViewId,
          name: 'Updated Name',
        });

        expect(result).toMatchObject({ name: 'Updated Name' });
      });

      it('should refuse every write to an own unlisted view outside the caller limits', async () => {
        settingPermissionsService.isPermissionFlagWithinLimits.mockResolvedValue(
          false,
        );
        viewService.findById.mockResolvedValue({
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: mockUserWorkspaceId,
        } as any);

        const tools = buildUserTools();

        await expect(
          tools.save_view.execute({
            name: 'My View',
            objectName: mockObjectNameSingular,
            isPrivate: true,
          }),
        ).rejects.toThrow(
          'You do not have permission to create workspace-level views',
        );
        await expect(
          tools.save_view.execute({ id: mockViewId, name: 'Updated Name' }),
        ).rejects.toThrow('You do not have permission to modify this view');
        await expect(
          tools.delete_view.execute({ id: mockViewId }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
        expect(viewService.deleteOne).not.toHaveBeenCalled();
      });

      it('should reject updating a workspace view without the Views permission', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        viewService.findById.mockResolvedValue(mockView as any);

        await expect(
          buildUserTools().save_view.execute({
            id: mockViewId,
            name: 'Updated Name',
          }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
      });

      it('should treat another users unlisted view as missing for a Views holder', async () => {
        viewService.findById.mockResolvedValue({
          ...mockView,
          isPrivate: true,
          createdByUserWorkspaceId: 'other-user-workspace-id',
        } as any);

        await expect(
          buildUserTools().save_view.execute({
            id: mockViewId,
            name: 'Updated Name',
          }),
        ).rejects.toThrow(`View with id ${mockViewId} not found`);
      });

      it('should throw when the view does not exist', async () => {
        viewService.findById.mockResolvedValue(null);

        await expect(
          buildUserTools().save_view.execute({
            id: 'b6e9a7f5-2c8d-4fd0-8c6c-7d8e9fa0b1c2',
            name: 'Updated Name',
          }),
        ).rejects.toThrow(
          'View with id b6e9a7f5-2c8d-4fd0-8c6c-7d8e9fa0b1c2 not found',
        );
      });

      it('should let someone who can update the page edit its widget view', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        canUpdateWidgetView.mockResolvedValue(true);

        const widgetView = { ...mockView, type: ViewType.TABLE_WIDGET };

        viewService.findById.mockResolvedValue(widgetView as any);
        viewService.findByIdWithRelations.mockResolvedValue({
          ...savedView,
          ...widgetView,
        } as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          ...savedView,
          ...widgetView,
        } as any);

        await buildUserTools().save_view.execute({
          id: mockViewId,
          type: ViewType.LIST_WIDGET,
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({ type: ViewType.LIST_WIDGET }),
          }),
        );
      });

      it('should let someone who can update the page send back a whole get_view result', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        canUpdateWidgetView.mockResolvedValue(true);

        const widgetView = {
          ...savedView,
          type: ViewType.TABLE_WIDGET,
          viewFields: [
            {
              id: 'view-field-id',
              fieldMetadataId: mockNameFieldMetadataId,
              isCanonical: true,
              isVisible: true,
              size: 150,
              position: 0,
              label: 'Company',
            },
          ],
        };

        viewService.findById.mockResolvedValue(widgetView as any);
        viewService.findByIdWithRelations.mockResolvedValue(widgetView as any);
        viewService.findByIdWithRelationsVisibleToCallerOrThrow.mockResolvedValue(
          widgetView as any,
        );
        completeViewUpsertService.upsertCompleteView.mockResolvedValue(
          widgetView as any,
        );

        const tools = buildUserTools();
        const { result } = (await tools.get_view.execute({
          id: mockViewId,
        })) as { result: SaveViewInput };

        await tools.save_view.execute({
          ...result,
          type: ViewType.LIST_WIDGET,
          fields: result.fields?.map((field) => ({ ...field, size: 300 })),
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({ type: ViewType.LIST_WIDGET }),
          }),
        );
      });

      it('should require the Views permission to rename a widget view', async () => {
        settingPermissionsService.hasPermissionFlag.mockResolvedValue(false);
        canUpdateWidgetView.mockResolvedValue(true);
        viewService.findById.mockResolvedValue({
          ...mockView,
          type: ViewType.TABLE_WIDGET,
        } as any);
        viewService.findByIdWithRelations.mockResolvedValue({
          ...savedView,
          type: ViewType.TABLE_WIDGET,
        } as any);

        await expect(
          buildUserTools().save_view.execute({
            id: mockViewId,
            name: 'Renamed widget view',
          }),
        ).rejects.toThrow('You do not have permission to modify this view');
        expect(
          completeViewUpsertService.upsertCompleteView,
        ).not.toHaveBeenCalled();
      });

      it.each([
        [ViewType.TABLE_WIDGET, ViewType.TABLE],
        [ViewType.TABLE, ViewType.LIST_WIDGET],
        [ViewType.TABLE, ViewType.FIELDS_WIDGET],
        [ViewType.FIELDS_WIDGET, ViewType.TABLE],
        [ViewType.FIELDS_WIDGET, ViewType.TABLE_WIDGET],
      ])(
        'should refuse to turn a %s view into %s',
        async (currentType, nextType) => {
          viewService.findById.mockResolvedValue({
            ...mockView,
            type: currentType,
          } as any);

          await expect(
            buildUserTools().save_view.execute({
              id: mockViewId,
              type: nextType,
            }),
          ).rejects.toThrow(`A ${currentType} view cannot become ${nextType}`);
          expect(
            completeViewUpsertService.upsertCompleteView,
          ).not.toHaveBeenCalled();
        },
      );

      it('should keep a board grouped by a many-to-one relation when its get_view result is sent back', async () => {
        const kanbanView = {
          ...savedView,
          type: ViewType.KANBAN,
          mainGroupByFieldMetadataId: mockAccountOwnerFieldMetadataId,
        };

        viewService.findById.mockResolvedValue(kanbanView as any);
        viewService.findByIdWithRelationsVisibleToCallerOrThrow.mockResolvedValue(
          kanbanView as any,
        );
        completeViewUpsertService.upsertCompleteView.mockResolvedValue(
          kanbanView as any,
        );

        const tools = buildUserTools();
        const { result } = (await tools.get_view.execute({
          id: mockViewId,
        })) as { result: SaveViewInput };

        await tools.save_view.execute({ ...result, name: 'Accounts by owner' });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({
              name: 'Accounts by owner',
              mainGroupByFieldMetadataId: mockAccountOwnerFieldMetadataId,
            }),
          }),
        );
      });

      it('should refuse to group a widget view by a relation', async () => {
        viewService.findById.mockResolvedValue({
          ...mockView,
          type: ViewType.TABLE_WIDGET,
        } as any);

        await expect(
          buildUserTools().save_view.execute({
            id: mockViewId,
            mainGroupByFieldName: 'accountOwner',
          }),
        ).rejects.toThrow('only SELECT fields can');
      });

      it('should clear the grouping and the calendar end field when given null', async () => {
        viewService.findById.mockResolvedValue({
          ...mockView,
          mainGroupByFieldMetadataId: mockStageFieldMetadataId,
        } as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue(
          savedView as any,
        );

        await buildUserTools().save_view.execute({
          id: mockViewId,
          mainGroupByFieldName: null,
          calendarEndFieldName: null,
          kanbanAggregateOperation: null,
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({
              mainGroupByFieldMetadataId: null,
              calendarEndFieldMetadataId: null,
              kanbanAggregateOperation: null,
            }),
          }),
        );
      });

      it('should refuse to clear the grouping of a KANBAN view', async () => {
        viewService.findById.mockResolvedValue({
          ...mockView,
          type: ViewType.KANBAN,
          mainGroupByFieldMetadataId: mockStageFieldMetadataId,
        } as any);

        await expect(
          buildUserTools().save_view.execute({
            id: mockViewId,
            mainGroupByFieldName: null,
          }),
        ).rejects.toThrow('KANBAN views require mainGroupByFieldName');
      });

      it('should resolve an extra related-record column and its relation scope by name', async () => {
        viewService.findById.mockResolvedValue(mockView as any);
        completeViewUpsertService.upsertCompleteView.mockResolvedValue(
          savedView as any,
        );

        await buildUserTools().save_view.execute({
          id: mockViewId,
          fields: [
            { fieldName: 'name' },
            {
              fieldName: 'people',
              isCanonical: false,
              relationTargetFieldName: 'jobTitle',
              relationScope: {
                filters: [
                  {
                    fieldName: 'jobTitle',
                    operand: 'IS_NOT_EMPTY',
                    value: '',
                    filterGroupId: 'any',
                  },
                ],
                filterGroups: [{ id: 'any', logicalOperator: 'OR' }],
                sorts: [{ fieldName: 'jobTitle' }],
                limit: 1,
              },
            },
          ],
        });

        const [{ fields }] =
          completeViewUpsertService.upsertCompleteView.mock.calls[0];
        const scopeFilterGroupId =
          fields?.[1].relationScope?.filterGroups[0].id;

        expect(fields).toEqual([
          { fieldMetadataId: mockNameFieldMetadataId },
          {
            fieldMetadataId: mockPeopleFieldMetadataId,
            relationTargetFieldMetadataId: mockJobTitleFieldMetadataId,
            isCanonical: false,
            relationScope: {
              filters: [
                {
                  id: expect.any(String),
                  fieldMetadataId: mockJobTitleFieldMetadataId,
                  operand: 'IS_NOT_EMPTY',
                  value: '',
                  filterGroupId: scopeFilterGroupId,
                },
              ],
              filterGroups: [{ id: expect.any(String), logicalOperator: 'OR' }],
              sorts: [
                {
                  fieldMetadataId: mockJobTitleFieldMetadataId,
                  direction: 'ASC',
                },
              ],
              limit: 1,
            },
          },
        ]);
        expect(scopeFilterGroupId).not.toBe('any');
      });
    });

    describe('save_view tool: children', () => {
      it('should create a view with fields, filters, and sorts referenced by name in one call', async () => {
        completeViewUpsertService.upsertCompleteView.mockResolvedValue({
          id: 'new-view-id',
          name: 'Pipeline',
          objectMetadataId: mockObjectMetadataId,
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
          viewFields: [
            {
              fieldMetadataId: mockNameFieldMetadataId,
              isCanonical: true,
              isVisible: true,
              size: 180,
              position: 0,
            },
          ],
          viewFilters: [],
          viewSorts: [
            {
              fieldMetadataId: mockNameFieldMetadataId,
              direction: ViewSortDirection.DESC,
            },
          ],
        } as any);

        const tools = buildViewTools({
          workspaceId: mockWorkspaceId,
          userWorkspaceId: mockUserWorkspaceId,
        });

        const { result } = await tools.save_view.execute({
          objectName: mockObjectNameSingular,
          name: 'Pipeline',
          type: ViewType.TABLE,
          fields: [{ fieldName: 'name' }, { fieldName: 'stage' }],
          filters: [{ fieldName: 'stage', operand: 'IS_NOT', value: ['WON'] }],
          sorts: [{ fieldName: 'name', direction: 'DESC' }],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            workspaceId: mockWorkspaceId,
            authContext: expect.objectContaining({ type: 'user' }),
            existingViewId: undefined,
            objectMetadataId: mockObjectMetadataId,
            settings: expect.objectContaining({
              name: 'Pipeline',
              type: ViewType.TABLE,
            }),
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
          objectName: mockObjectNameSingular,
          name: 'Pipeline',
          type: ViewType.TABLE,
          icon: 'IconTable',
          isPrivate: false,
          fields: [{ fieldName: 'name', isVisible: true, size: 180 }],
          filterGroups: [],
          filters: [],
          sorts: [{ fieldName: 'name', direction: 'DESC' }],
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

        await tools.save_view.execute({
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
          tools.save_view.execute({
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

        await tools.save_view.execute({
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

        await tools.save_view.execute({
          id: mockViewId,
          calendarEndFieldName: 'endsAt',
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            objectMetadataId: mockObjectMetadataId,
            settings: expect.objectContaining({
              calendarEndFieldMetadataId: mockCalendarEndFieldMetadataId,
            }),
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

        await tools.save_view.execute({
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

        await tools.save_view.execute({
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
          groups: [{ fieldValue: 'WON' }],
        });

        expect(
          completeViewUpsertService.upsertCompleteView,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            existingViewId: mockViewId,
            settings: expect.objectContaining({
              type: ViewType.KANBAN,
              mainGroupByFieldMetadataId: mockStageFieldMetadataId,
            }),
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
          tools.save_view.execute({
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
          tools.save_view.execute({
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
          tools.save_view.execute({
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
  });
});
