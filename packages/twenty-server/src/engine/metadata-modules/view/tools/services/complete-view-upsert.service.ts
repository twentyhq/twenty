import { Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import { isUndefined } from '@sniptt/guards';
import { ViewType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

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
import { ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { type CompleteViewSettings } from 'src/engine/metadata-modules/view/tools/types/complete-view-settings.type';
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
    settings,
    fields,
    filterGroups,
    filters,
    sorts,
    viewGroups,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    existingViewId?: string;
    objectMetadataId: string;
    settings: CompleteViewSettings;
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
          settings,
          applicationUniversalIdentifier,
          flatViewMaps,
          flatViewGroupMaps,
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
        })
      : this.buildCreateViewRootOperationsOrThrow({
          objectMetadataId,
          settings,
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
    settings,
    createdByUserWorkspaceId,
    flatApplication,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    flatObjectMetadataMaps,
  }: {
    objectMetadataId: string;
    settings: CompleteViewSettings;
    createdByUserWorkspaceId?: string;
    flatApplication: FlatApplication;
    flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
    flatFieldMetadataOptionMaps: AllFlatEntityMaps['flatFieldMetadataOptionMaps'];
    flatObjectMetadataMaps: AllFlatEntityMaps['flatObjectMetadataMaps'];
  }): ViewUpsertRootOperations {
    const { flatViewToCreate, flatViewGroupsToCreate } =
      fromCreateViewInputToFlatViewToCreate({
        createViewInput: {
          ...settings,
          name: settings.name ?? 'Untitled view',
          objectMetadataId,
          icon: settings.icon ?? 'IconList',
          type: settings.type ?? ViewType.TABLE,
          isPrivate: settings.isPrivate ?? false,
          mainGroupByFieldMetadataId:
            settings.mainGroupByFieldMetadataId ?? undefined,
          kanbanAggregateOperation:
            settings.kanbanAggregateOperation ?? undefined,
          kanbanAggregateOperationFieldMetadataId:
            settings.kanbanAggregateOperationFieldMetadataId ?? undefined,
          calendarFieldMetadataId:
            settings.calendarFieldMetadataId ?? undefined,
          calendarEndFieldMetadataId:
            settings.calendarEndFieldMetadataId ?? undefined,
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
    settings,
    applicationUniversalIdentifier,
    flatViewMaps,
    flatViewGroupMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
  }: {
    existingViewId: string;
    settings: CompleteViewSettings;
    applicationUniversalIdentifier: string;
    flatViewMaps: AllFlatEntityMaps['flatViewMaps'];
    flatViewGroupMaps: AllFlatEntityMaps['flatViewGroupMaps'];
    flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
    flatFieldMetadataOptionMaps: AllFlatEntityMaps['flatFieldMetadataOptionMaps'];
  }): ViewUpsertRootOperations {
    // null clears a setting, so only undefined means unchanged
    if (Object.values(settings).every(isUndefined)) {
      return { viewId: existingViewId };
    }

    const {
      flatViewToUpdate,
      flatViewGroupsToDelete,
      flatViewGroupsToCreate,
      flatViewGroupsToUpdate,
    } = fromUpdateViewInputToFlatViewToUpdateOrThrow({
      updateViewInput: { ...settings, id: existingViewId },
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
      ...([
        flatViewGroupsToCreate,
        flatViewGroupsToDelete,
        flatViewGroupsToUpdate,
      ].some(isNonEmptyArray)
        ? {
            viewGroup: {
              flatEntityToCreate: flatViewGroupsToCreate,
              flatEntityToDelete: flatViewGroupsToDelete,
              flatEntityToUpdate: flatViewGroupsToUpdate,
            },
          }
        : {}),
    };
  }
}
