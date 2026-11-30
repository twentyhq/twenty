import { BadRequestException, Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import { RelationType } from 'twenty-shared/types';
import {
  buildRecordExportColumns,
  combineFilters,
  computeLookupColumnLabel,
  isDefined,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';

import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RECORD_EXPORT_PAGE_SIZE } from 'src/engine/core-modules/record-export/constants/record-export.constants';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import { type RecordExportParameters } from 'src/engine/core-modules/record-export/types/record-export-parameters.type';
import { type RecordExportQueryContext } from 'src/engine/core-modules/record-export/types/record-export-query-context.type';
import { type RecordExportViewColumn } from 'src/engine/core-modules/record-export/types/record-export-view-column.type';
import { buildRecordExportFields } from 'src/engine/core-modules/record-export/utils/build-record-export-fields.util';
import { buildRecordExportSelectedFields } from 'src/engine/core-modules/record-export/utils/build-record-export-selected-fields.util';
import { getRecordExportLocale } from 'src/engine/core-modules/record-export/utils/get-record-export-locale.util';
import { getRecordExportViewDraftOrThrow } from 'src/engine/core-modules/record-export/utils/get-record-export-view-draft-or-throw.util';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { resolveEffectiveTranslatedFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-translated-flat-entity.util';
import { DEFAULT_TIMEZONE } from 'src/engine/metadata-modules/view/constants/default-timezone.constant';
import { type ViewDraftInput } from 'src/engine/metadata-modules/view/dtos/inputs/view-draft.input';
import { computeViewDraftQueryParams } from 'src/engine/metadata-modules/view/utils/compute-view-draft-query-params.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { resolveRelationTargetFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/resolve-relation-target-flat-field-metadata.util';

@Injectable()
export class RecordExportQueryService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly commonFindManyQueryRunnerService: CommonFindManyQueryRunnerService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
  ) {}

  async buildContext({
    parameters,
    authContext,
    shouldIncludeInactiveFields = false,
  }: {
    parameters: RecordExportParameters;
    authContext: WorkspaceAuthContext;
    shouldIncludeInactiveFields?: boolean;
  }): Promise<RecordExportQueryContext> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
      );
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityMaps: flatObjectMetadataMaps,
      flatEntityId: parameters.objectMetadataId,
    });
    const viewDraft = getRecordExportViewDraftOrThrow(parameters);
    const viewColumns = await this.resolveViewColumns({
      viewDraft,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      authContext,
      shouldIncludeInactiveFields,
    });
    const columns = buildRecordExportColumns(
      buildRecordExportFields({
        viewColumns,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        shouldIncludeInactiveFields,
      }),
    );
    const { filter: viewFilter, orderBy: viewOrderBy } =
      computeViewDraftQueryParams({
        viewDraft,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        filterValueDependencies: {
          currentWorkspaceMemberId: isUserAuthContext(authContext)
            ? authContext.workspaceMemberId
            : undefined,
          timeZone: parameters.timeZone ?? DEFAULT_TIMEZONE,
        },
      });

    return {
      columns,
      selectedFields: buildRecordExportSelectedFields(columns),
      filter: combineFilters([
        viewFilter,
        await this.computeAnyFieldFilter({
          anyFieldFilterValue: viewDraft.anyFieldFilterValue,
          flatObjectMetadata,
          flatFieldMetadataMaps,
          authContext,
        }),
        parameters.filter ?? {},
      ]),
      // The view's order ends with the manual position, which must stay last
      orderBy: [...(parameters.orderBy ?? []), ...viewOrderBy],
      queryRunnerContext: {
        authContext,
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        objectIdByNameSingular: buildObjectIdByNameMaps(flatObjectMetadataMaps)
          .idByNameSingular,
      },
    };
  }

  async countRecords({
    context,
  }: {
    context: RecordExportQueryContext;
  }): Promise<number> {
    const { results } = await withWorkspaceAuthContext(
      context.queryRunnerContext.authContext,
      () =>
        this.commonFindManyQueryRunnerService.execute(
          {
            filter: context.filter,
            selectedFields: {
              ...context.selectedFields,
              aggregates: ['totalCount'],
            },
            first: 0,
          },
          context.queryRunnerContext,
        ),
    );
    if (!isDefined(results.totalCount)) {
      throw new RecordExportException(
        'Export record count is unavailable',
        'RECORD_COUNT_UNAVAILABLE',
      );
    }
    return Number(results.totalCount);
  }

  async readPage({
    context,
    after,
    first = RECORD_EXPORT_PAGE_SIZE,
  }: {
    context: RecordExportQueryContext;
    after?: string;
    first?: number;
  }) {
    return withWorkspaceAuthContext(
      context.queryRunnerContext.authContext,
      () =>
        this.commonFindManyQueryRunnerService.execute(
          {
            filter: context.filter,
            orderBy: context.orderBy,
            selectedFields: context.selectedFields,
            first,
            after,
            shouldBypassQueryMaxRecords: true,
          },
          context.queryRunnerContext,
        ),
    );
  }

  private async resolveViewColumns({
    viewDraft,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    authContext,
    shouldIncludeInactiveFields,
  }: {
    viewDraft: ViewDraftInput;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    authContext: WorkspaceAuthContext;
    shouldIncludeInactiveFields: boolean;
  }): Promise<RecordExportViewColumn[]> {
    const rawViewColumns = viewDraft.viewFields.map((viewField) => {
      const field = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityId: viewField.fieldMetadataId,
      });

      if (field.objectMetadataId !== flatObjectMetadata.id) {
        throw new BadRequestException(
          t`An export field is no longer available.`,
        );
      }

      return {
        viewField,
        field,
        lookupTargetField: isDefined(viewField.relationTargetFieldMetadataId)
          ? this.resolveLookupTargetFieldOrThrow({
              field,
              relationTargetFieldMetadataId:
                viewField.relationTargetFieldMetadataId,
              flatFieldMetadataMaps,
            })
          : undefined,
      };
    });
    const getI18nContext =
      await this.applicationTranslationCatalogService.getI18nContextByApplicationId(
        {
          applicationIds: rawViewColumns.flatMap(
            ({ field, lookupTargetField }) => [
              field.applicationId,
              ...(isDefined(lookupTargetField)
                ? [lookupTargetField.applicationId]
                : []),
            ],
          ),
          locale: getRecordExportLocale(authContext),
          workspaceId: authContext.workspace.id,
        },
      );
    const translate = (field: FlatFieldMetadata) =>
      resolveEffectiveTranslatedFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: field,
        i18nContext: getI18nContext(field.applicationId),
      });
    const viewColumns = rawViewColumns.map(
      ({ viewField, field: rawField, lookupTargetField: rawTargetField }) => {
        const field = translate(rawField);
        const lookupTargetField = isDefined(rawTargetField)
          ? translate(rawTargetField)
          : undefined;
        const defaultLabel = isDefined(lookupTargetField)
          ? computeLookupColumnLabel({
              relationFieldLabel: field.label,
              lookupTargetFieldLabel: lookupTargetField.label,
            })
          : field.label;

        return {
          field,
          lookupTargetField,
          label: isNonEmptyString(viewField.label)
            ? viewField.label
            : defaultLabel,
        };
      },
    );

    if (
      !shouldIncludeInactiveFields &&
      viewColumns.some(({ field }) => !field.isActive)
    ) {
      throw new BadRequestException(t`An export field is no longer available.`);
    }

    return viewColumns;
  }

  private resolveLookupTargetFieldOrThrow({
    field,
    relationTargetFieldMetadataId,
    flatFieldMetadataMaps,
  }: {
    field: FlatFieldMetadata;
    relationTargetFieldMetadataId: string;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  }): FlatFieldMetadata {
    const relationTargetFieldMetadataUniversalIdentifier =
      flatFieldMetadataMaps.universalIdentifierById[
        relationTargetFieldMetadataId
      ];
    const relationTarget = isDefined(
      relationTargetFieldMetadataUniversalIdentifier,
    )
      ? resolveRelationTargetFlatFieldMetadata({
          flatFieldMetadata: field,
          relationTargetFieldMetadataUniversalIdentifier,
          flatFieldMetadataMaps,
          relationType: RelationType.MANY_TO_ONE,
        })
      : undefined;

    if (!isDefined(relationTarget) || 'failureReason' in relationTarget) {
      throw new BadRequestException(t`An export field is no longer available.`);
    }

    return findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityMaps: flatFieldMetadataMaps,
      flatEntityId: relationTargetFieldMetadataId,
    });
  }

  // The search box looks through every field the requester can read, as in the app
  private async computeAnyFieldFilter({
    anyFieldFilterValue,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    authContext,
  }: {
    anyFieldFilterValue?: string | null;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    authContext: WorkspaceAuthContext;
  }) {
    if (!isNonEmptyString(anyFieldFilterValue)) {
      return {};
    }

    const unreadableFieldMetadataIds =
      await this.recordFieldPermissionsReadService.findUnreadableFields({
        principals:
          await this.principalPermissionsReadService.resolvePermissionsPrincipals(
            { authContext },
          ),
        objectMetadataId: flatObjectMetadata.id,
      });

    return turnAnyFieldFilterIntoRecordGqlFilter({
      filterValue: anyFieldFilterValue,
      fields: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatObjectMetadata.fieldIds,
        flatEntityMaps: flatFieldMetadataMaps,
      }).filter(
        (field) => field.isActive && !unreadableFieldMetadataIds.has(field.id),
      ),
    }).recordGqlOperationFilter;
  }
}
