import { Injectable } from '@nestjs/common';

import { type RecordGqlOperationFilter, ViewType } from 'twenty-shared/types';
import { getValidTimeZoneOrUndefined, isDefined } from 'twenty-shared/utils';

import { type ObjectRecordOrderBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { DEFAULT_TIMEZONE } from 'src/engine/metadata-modules/view/constants/default-timezone.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { computeViewRecordGqlOperationFilter } from 'src/engine/metadata-modules/view/utils/compute-view-record-gql-operation-filter.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { computeRecordGqlOperationOrderByFromFlatMaps } from 'src/engine/utils/compute-record-gql-operation-order-by-from-flat-maps.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type ViewQueryParams = {
  objectNameSingular: string;
  filter: RecordGqlOperationFilter;
  orderBy: ObjectRecordOrderBy;
  viewName: string;
  viewType: ViewType;
};

@Injectable()
export class ViewQueryParamsService {
  constructor(
    private readonly viewService: ViewService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async resolveViewToQueryParams({
    viewId,
    workspaceId,
    currentWorkspaceMemberId,
  }: {
    viewId: string;
    workspaceId: string;
    currentWorkspaceMemberId?: string;
  }): Promise<ViewQueryParams> {
    const view =
      await this.viewService.findByIdWithRelationsVisibleToCallerOrThrow({
        id: viewId,
        workspaceId,
      });

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    const objectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: view.objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    const timeZone = await this.getWorkspaceMemberTimezoneIfAvailable(
      currentWorkspaceMemberId,
    );

    const filter = computeViewRecordGqlOperationFilter({
      viewFilters: view.viewFilters ?? [],
      viewFilterGroups: view.viewFilterGroups ?? [],
      presetFilter: view.presetFilter,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      filterValueDependencies: { currentWorkspaceMemberId, timeZone },
    });

    const orderBy =
      computeRecordGqlOperationOrderByFromFlatMaps({
        recordSorts: view.viewSorts ?? [],
        flatObjectMetadata: objectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }) ?? [];

    return {
      objectNameSingular: objectMetadata.nameSingular,
      filter,
      orderBy,
      viewName: view.name,
      viewType: view.type,
    };
  }

  async getWorkspaceMemberTimezoneIfAvailable(
    currentWorkspaceMemberId?: string,
  ): Promise<string> {
    if (!isDefined(currentWorkspaceMemberId)) {
      return DEFAULT_TIMEZONE;
    }

    try {
      const workspaceMemberRepository =
        this.workspaceOrmManager.getRepositoryWithoutPermissionChecks<WorkspaceMemberWorkspaceEntity>(
          'workspaceMember',
        );

      const workspaceMember = await workspaceMemberRepository.findOne({
        where: { id: currentWorkspaceMemberId },
      });

      return (
        getValidTimeZoneOrUndefined(workspaceMember?.timeZone) ??
        DEFAULT_TIMEZONE
      );
    } catch {
      return DEFAULT_TIMEZONE;
    }
  }
}
