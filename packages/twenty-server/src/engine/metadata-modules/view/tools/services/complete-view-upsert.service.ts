import { Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import {
  AggregateOperations,
  ViewCalendarLayout,
  ViewType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import {
  type CompleteViewFieldSpec,
  type CompleteViewFilterGroupSpec,
  type CompleteViewFilterSpec,
  type CompleteViewGroupSpec,
  type CompleteViewSortSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { buildCompleteViewChildrenFlatOperationsOrThrow } from 'src/engine/metadata-modules/flat-view/utils/build-complete-view-children-flat-operations-or-throw.util';
import { fromCreateViewInputToFlatViewToCreate } from 'src/engine/metadata-modules/flat-view/utils/from-create-view-input-to-flat-view-to-create.util';
import { fromUpdateViewInputToFlatViewToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view/utils/from-update-view-input-to-flat-view-to-update-or-throw.util';
import { type UpdateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/update-view.input';
import { ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

type ViewUpsertFlatEntityOperations = {
  view?: FlatEntityToCreateDeleteUpdate<'view'>;
  viewGroup?: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
  viewField?: FlatEntityToCreateDeleteUpdate<'viewField'>;
  viewFilterGroup?: FlatEntityToCreateDeleteUpdate<'viewFilterGroup'>;
  viewFilter?: FlatEntityToCreateDeleteUpdate<'viewFilter'>;
  viewSort?: FlatEntityToCreateDeleteUpdate<'viewSort'>;
};

type ViewUpsertRootOperations = Pick<
  ViewUpsertFlatEntityOperations,
  'view' | 'viewGroup'
> & {
  viewId: string;
  viewUniversalIdentifier?: string;
};

// One migration for the view and its children, which are updated in place
@Injectable()
export class CompleteViewUpsertService {
  constructor(
    private readonly viewService: ViewService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
  ) {}

  async upsertCompleteView({
    workspaceId,
    authContext,
    existingViewId,
    objectMetadataId,
    name,
    icon,
    type,
    isPrivate,
    mainGroupByFieldMetadataId,
    shouldHideEmptyGroups,
    kanbanAggregateOperation,
    kanbanAggregateOperationFieldMetadataId,
    calendarLayout,
    calendarFieldMetadataId,
    calendarEndFieldMetadataId,
    fields,
    filterGroups,
    filters,
    sorts,
    viewGroups,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    existingViewId?: string;
    objectMetadataId?: string;
    name?: string;
    icon?: string;
    type?: ViewType;
    isPrivate?: boolean;
    mainGroupByFieldMetadataId?: string | null;
    shouldHideEmptyGroups?: boolean;
    kanbanAggregateOperation?: AggregateOperations | null;
    kanbanAggregateOperationFieldMetadataId?: string | null;
    calendarLayout?: ViewCalendarLayout;
    calendarFieldMetadataId?: string;
    calendarEndFieldMetadataId?: string | null;
    fields?: CompleteViewFieldSpec[];
    filterGroups?: CompleteViewFilterGroupSpec[];
    filters?: CompleteViewFilterSpec[];
    sorts?: CompleteViewSortSpec[];
    viewGroups?: CompleteViewGroupSpec[];
  }): Promise<ViewDTO> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const applicationUniversalIdentifier =
      workspaceCustomFlatApplication.universalIdentifier;

    const {
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
      flatViewMaps,
      flatViewGroupMaps,
      flatViewFieldMaps,
      flatViewFilterMaps,
      flatViewSortMaps,
      flatViewFieldGroupMaps,
      flatViewFilterGroupMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
            'flatObjectMetadataMaps',
            'flatViewMaps',
            'flatViewGroupMaps',
            'flatViewFieldMaps',
            'flatViewFilterMaps',
            'flatViewSortMaps',
            'flatViewFieldGroupMaps',
            'flatViewFilterGroupMaps',
          ],
        },
      );

    const isCreatingView = !isDefined(existingViewId);

    const rootOperations = isDefined(existingViewId)
      ? this.buildUpdateViewRootOperationsOrThrow({
          existingViewId,
          updateViewInput: {
            name,
            icon,
            type,
            mainGroupByFieldMetadataId,
            shouldHideEmptyGroups,
            kanbanAggregateOperation,
            kanbanAggregateOperationFieldMetadataId,
            calendarLayout,
            calendarFieldMetadataId,
            calendarEndFieldMetadataId,
          },
          applicationUniversalIdentifier,
          flatViewMaps,
          flatViewGroupMaps,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
        })
      : this.buildCreateViewRootOperationsOrThrow({
          objectMetadataId,
          name,
          icon,
          type,
          isPrivate,
          mainGroupByFieldMetadataId: mainGroupByFieldMetadataId ?? undefined,
          shouldHideEmptyGroups,
          kanbanAggregateOperation: kanbanAggregateOperation ?? undefined,
          kanbanAggregateOperationFieldMetadataId:
            kanbanAggregateOperationFieldMetadataId ?? undefined,
          calendarLayout,
          calendarFieldMetadataId,
          calendarEndFieldMetadataId: calendarEndFieldMetadataId ?? undefined,
          createdByUserWorkspaceId:
            getUserWorkspaceIdFromAuthContext(authContext),
          flatApplication: workspaceCustomFlatApplication,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          flatObjectMetadataMaps,
        });

    const { viewId, viewUniversalIdentifier } = rootOperations;

    const flatViewMapsForChildren =
      isCreatingView && isDefined(viewUniversalIdentifier)
        ? {
            ...flatViewMaps,
            universalIdentifierById: {
              ...flatViewMaps.universalIdentifierById,
              [viewId]: viewUniversalIdentifier,
            },
          }
        : flatViewMaps;

    const childrenOperations = buildCompleteViewChildrenFlatOperationsOrThrow({
      viewId,
      flatApplication: workspaceCustomFlatApplication,
      viewGroupOperations: rootOperations.viewGroup,
      flatFieldMetadataMaps,
      flatViewMaps: flatViewMapsForChildren,
      flatViewFieldMaps,
      flatViewFilterMaps,
      flatViewFilterGroupMaps,
      flatViewSortMaps,
      flatViewGroupMaps,
      flatViewFieldGroupMaps,
      fields,
      filterGroups,
      filters,
      sorts,
      viewGroups,
    });

    const allFlatEntityOperationByMetadataName: ViewUpsertFlatEntityOperations =
      {
        ...(isDefined(rootOperations.view) && { view: rootOperations.view }),
        ...childrenOperations,
      };

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName,
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while upserting complete view',
      );
    }

    const view = await this.viewService.findByIdWithRelations(
      viewId,
      workspaceId,
    );

    if (!isDefined(view)) {
      throw new ViewException(
        t`View not found after upsert`,
        ViewExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    return view;
  }

  private buildCreateViewRootOperationsOrThrow({
    objectMetadataId,
    name,
    icon,
    type,
    isPrivate,
    mainGroupByFieldMetadataId,
    shouldHideEmptyGroups,
    kanbanAggregateOperation,
    kanbanAggregateOperationFieldMetadataId,
    calendarLayout,
    calendarFieldMetadataId,
    calendarEndFieldMetadataId,
    createdByUserWorkspaceId,
    flatApplication,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    flatObjectMetadataMaps,
  }: {
    objectMetadataId?: string;
    name?: string;
    icon?: string;
    type?: ViewType;
    isPrivate?: boolean;
    mainGroupByFieldMetadataId?: string;
    shouldHideEmptyGroups?: boolean;
    kanbanAggregateOperation?: AggregateOperations;
    kanbanAggregateOperationFieldMetadataId?: string;
    calendarLayout?: ViewCalendarLayout;
    calendarFieldMetadataId?: string;
    calendarEndFieldMetadataId?: string;
    createdByUserWorkspaceId?: string;
    flatApplication: FlatApplication;
    flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
    flatFieldMetadataOptionMaps: AllFlatEntityMaps['flatFieldMetadataOptionMaps'];
    flatObjectMetadataMaps: AllFlatEntityMaps['flatObjectMetadataMaps'];
  }): ViewUpsertRootOperations {
    if (!isDefined(objectMetadataId)) {
      throw new ViewException(
        t`ObjectMetadataId is required when creating a view`,
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    const { flatViewToCreate, flatViewGroupsToCreate } =
      fromCreateViewInputToFlatViewToCreate({
        createViewInput: {
          name: name ?? 'Untitled view',
          objectMetadataId,
          icon: icon ?? 'IconList',
          type: type ?? ViewType.TABLE,
          isPrivate: isPrivate ?? false,
          mainGroupByFieldMetadataId,
          shouldHideEmptyGroups,
          kanbanAggregateOperation,
          kanbanAggregateOperationFieldMetadataId,
          calendarLayout,
          calendarFieldMetadataId,
          calendarEndFieldMetadataId,
        },
        createdByUserWorkspaceId,
        flatApplication,
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
        flatObjectMetadataMaps,
      });

    return {
      viewId: flatViewToCreate.id,
      viewUniversalIdentifier: flatViewToCreate.universalIdentifier,
      view: {
        flatEntityToCreate: [flatViewToCreate],
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      ...(flatViewGroupsToCreate.length > 0
        ? {
            viewGroup: {
              flatEntityToCreate: flatViewGroupsToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          }
        : {}),
    };
  }

  private buildUpdateViewRootOperationsOrThrow({
    existingViewId,
    updateViewInput,
    applicationUniversalIdentifier,
    flatViewMaps,
    flatViewGroupMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
  }: {
    existingViewId: string;
    updateViewInput: Omit<UpdateViewInput, 'id'>;
    applicationUniversalIdentifier: string;
    flatViewMaps: AllFlatEntityMaps['flatViewMaps'];
    flatViewGroupMaps: AllFlatEntityMaps['flatViewGroupMaps'];
    flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
    flatFieldMetadataOptionMaps: AllFlatEntityMaps['flatFieldMetadataOptionMaps'];
  }): ViewUpsertRootOperations {
    if (Object.values(updateViewInput).every((value) => value === undefined)) {
      return { viewId: existingViewId };
    }

    const { flatViewToUpdate, flatViewGroupsToDelete, flatViewGroupsToCreate } =
      fromUpdateViewInputToFlatViewToUpdateOrThrow({
        updateViewInput: {
          id: existingViewId,
          ...updateViewInput,
        },
        flatViewMaps,
        flatViewGroupMaps,
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
        callerApplicationUniversalIdentifier: applicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          applicationUniversalIdentifier,
      });

    return {
      viewId: existingViewId,
      view: {
        flatEntityToCreate: [],
        flatEntityToDelete: [],
        flatEntityToUpdate: [flatViewToUpdate],
      },
      ...(flatViewGroupsToCreate.length > 0 || flatViewGroupsToDelete.length > 0
        ? {
            viewGroup: {
              flatEntityToCreate: flatViewGroupsToCreate,
              flatEntityToDelete: flatViewGroupsToDelete,
              flatEntityToUpdate: [],
            },
          }
        : {}),
    };
  }
}
