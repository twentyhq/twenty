import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';

import { type PartialFieldMetadataItemOption } from 'twenty-shared/types';
import {
  combineFilters,
  isDefined,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';

import {
  type ObjectRecordFilter,
  type ObjectRecordOrderBy,
} from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { FilterArgProcessorService } from 'src/engine/api/common/common-args-processors/filter-arg-processor/filter-arg-processor.service';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { ViewFilterGroupService } from 'src/engine/metadata-modules/view-filter-group/services/view-filter-group.service';
import { ViewFilterService } from 'src/engine/metadata-modules/view-filter/services/view-filter.service';
import { ViewSortService } from 'src/engine/metadata-modules/view-sort/services/view-sort.service';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { computeViewRecordGqlOperationFilter } from 'src/engine/metadata-modules/view/utils/compute-view-record-gql-operation-filter.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { computeRecordGqlOperationOrderByFromFlatMaps } from 'src/engine/utils/compute-record-gql-operation-order-by-from-flat-maps.util';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class ViewRecordQueryService {
  constructor(
    private readonly viewFilterService: ViewFilterService,
    private readonly viewFilterGroupService: ViewFilterGroupService,
    private readonly viewSortService: ViewSortService,
    private readonly viewService: ViewService,
    private readonly filterArgProcessor: FilterArgProcessorService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
    private readonly viewQueryParamsService: ViewQueryParamsService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async buildRecordFilter({
    viewId,
    workspaceId,
    currentWorkspaceMemberId,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps,
    permissionsPrincipals,
  }: {
    viewId: string;
    workspaceId: string;
    currentWorkspaceMemberId: string | undefined;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
    flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
    permissionsPrincipals: PermissionsPrincipalsWithRolesContext | undefined;
  }): Promise<ObjectRecordFilter> {
    const [
      viewFilters,
      viewFilterGroups,
      view,
      unreadableFieldMetadataIds,
      timeZone,
    ] = await Promise.all([
      this.viewFilterService.findByViewId({ workspaceId, viewId }),
      this.viewFilterGroupService.findByViewId({ workspaceId, viewId }),
      this.findViewOfObjectOrThrow({
        viewId,
        workspaceId,
        flatObjectMetadata,
      }),
      this.recordFieldPermissionsReadService.findUnreadableFields({
        principals: permissionsPrincipals,
        objectMetadataId: flatObjectMetadata.id,
      }),
      this.viewQueryParamsService.getWorkspaceMemberTimezoneIfAvailable(
        currentWorkspaceMemberId,
      ),
    ]);

    const missingFieldMetadataId = viewFilters.find(
      (viewFilter) =>
        !isDefined(
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: viewFilter.fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          }),
        ),
    )?.fieldMetadataId;

    if (isDefined(missingFieldMetadataId)) {
      throw new CommonQueryRunnerException(
        `Field metadata not found for field ${missingFieldMetadataId}`,
        CommonQueryRunnerExceptionCode.INTERNAL_SERVER_ERROR,
        { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
      );
    }

    const fields = getFlatFieldsFromFlatObjectMetadata(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    )
      .filter((field) => !unreadableFieldMetadataIds.has(field.id))
      .map((field) => ({
        id: field.id,
        name: field.name,
        type: field.type,
        label: field.label,
        options: resolveFlatFieldMetadataOptions({
          flatFieldMetadata: field,
          flatFieldMetadataOptionMaps,
        }) as PartialFieldMetadataItemOption[],
      }));

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'view',
      });

    const visibleView = isVisibleToCaller(view) ? view : null;

    const filtersFromView = this.filterArgProcessor.process({
      filter: computeViewRecordGqlOperationFilter({
        viewFilters,
        viewFilterGroups,
        presetFilter: visibleView?.presetFilter,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        filterValueDependencies: { currentWorkspaceMemberId, timeZone },
      }),
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const { recordGqlOperationFilter: anyFieldFilter } =
      turnAnyFieldFilterIntoRecordGqlFilter({
        fields,
        filterValue: visibleView?.anyFieldFilterValue ?? '',
      });

    return combineFilters([filtersFromView, anyFieldFilter]);
  }

  async buildRecordOrderBy({
    viewId,
    workspaceId,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  }: {
    viewId: string;
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  }): Promise<ObjectRecordOrderBy | undefined> {
    const [viewSorts] = await Promise.all([
      this.viewSortService.findByViewId({ workspaceId, viewId }),
      this.findViewOfObjectOrThrow({ viewId, workspaceId, flatObjectMetadata }),
    ]);

    return computeRecordGqlOperationOrderByFromFlatMaps({
      recordSorts: viewSorts,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  // Another object's view would query fields this object lacks, and a missing one nothing
  private async findViewOfObjectOrThrow({
    viewId,
    workspaceId,
    flatObjectMetadata,
  }: {
    viewId: string;
    workspaceId: string;
    flatObjectMetadata: Pick<FlatObjectMetadata, 'id' | 'nameSingular'>;
  }): Promise<ViewDTO> {
    const view = await this.viewService.findById(viewId, workspaceId);

    if (!isDefined(view) || view.objectMetadataId !== flatObjectMetadata.id) {
      throw new CommonQueryRunnerException(
        `View ${viewId} not found for ${flatObjectMetadata.nameSingular}`,
        CommonQueryRunnerExceptionCode.INVALID_QUERY_INPUT,
        { userFriendlyMessage: msg`This view was not found.` },
      );
    }

    return view;
  }
}
