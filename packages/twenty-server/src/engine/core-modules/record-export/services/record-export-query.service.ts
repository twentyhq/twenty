import { BadRequestException, Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import { TOTAL_COUNT_GQL_FIELD_NAME } from 'twenty-shared/constants';
import {
  buildRecordExportColumns,
  buildRecordExportFieldsFromSelection,
  CustomError,
  isDefined,
} from 'twenty-shared/utils';

import { buildCommonSelectedFields } from 'src/engine/api/graphql/direct-execution/utils/build-common-selected-fields.util';
import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { RECORD_EXPORT_PAGE_SIZE } from 'src/engine/core-modules/record-export/constants/record-export.constants';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import {
  type RecordExportParameters,
  type RecordExportQueryParameters,
} from 'src/engine/core-modules/record-export/types/record-export-parameters.type';
import { type RecordExportQueryContext } from 'src/engine/core-modules/record-export/types/record-export-query-context.type';
import { computeSelectionKey } from 'src/engine/api/graphql/workspace-resolver-builder/utils/compute-selection-key.util';
import { buildRecordExportRowFormat } from 'src/engine/core-modules/record-export/utils/build-record-export-row-format.util';
import { findRecordExportApplicationIds } from 'src/engine/core-modules/record-export/utils/find-record-export-application-ids.util';
import { buildRecordExportSelectedFieldFinder } from 'src/engine/core-modules/record-export/utils/build-record-export-selected-field-finder.util';
import { expandMorphRelationExportFields } from 'src/engine/core-modules/record-export/utils/expand-morph-relation-export-fields.util';
import { parseRecordExportQueryOrThrow } from 'src/engine/core-modules/record-export/utils/parse-record-export-query-or-throw.util';
import { getRecordExportLocale } from 'src/engine/core-modules/record-export/utils/get-record-export-locale.util';
import { toRecordExportSelections } from 'src/engine/core-modules/record-export/utils/to-record-export-selections.util';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { getAggregateOperationLabel } from 'src/engine/utils/get-aggregate-operation-label.util';
import { getAggregateValueLabel } from 'src/engine/utils/get-aggregate-value-label.util';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { resolveEffectiveTranslatedFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-translated-flat-entity.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RecordExportQueryService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly commonFindManyQueryRunnerService: CommonFindManyQueryRunnerService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
    private readonly i18nService: I18nService,
  ) {}

  async buildContext({
    parameters,
    authContext,
    shouldIncludeInactiveFields = false,
  }: {
    parameters:
      | Pick<
          RecordExportParameters,
          'objectMetadataId' | 'fieldMetadataIds' | 'filter' | 'orderBy'
        >
      | RecordExportQueryParameters;
    authContext: WorkspaceAuthContext;
    shouldIncludeInactiveFields?: boolean;
  }): Promise<RecordExportQueryContext> {
    if ('query' in parameters) {
      return this.buildContextFromQuery({ parameters, authContext });
    }

    return this.buildContextFromFields({
      parameters,
      authContext,
      shouldIncludeInactiveFields,
    });
  }

  private async buildContextFromQuery({
    parameters,
    authContext,
  }: {
    parameters: RecordExportQueryParameters;
    authContext: WorkspaceAuthContext;
  }): Promise<RecordExportQueryContext> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      graphQLResolverNameMap,
    } = await this.workspaceCacheService.getOrRecompute(
      authContext.workspace.id,
      [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'graphQLResolverNameMap',
      ],
    );
    const { flatObjectMetadata, filter, orderBy, fieldSelections } =
      parseRecordExportQueryOrThrow({
        query: parameters.query,
        variables: parameters.variables,
        graphQLResolverNameMap,
        flatObjectMetadataMaps,
      });
    // Aliases can select edges and node more than once
    const nodeSelections = fieldSelections
      .filter(({ fieldName }) => fieldName === 'edges')
      .flatMap(({ selections }) =>
        selections.filter(({ fieldName }) => fieldName === 'node'),
      )
      .flatMap(({ selections }) => selections);
    const getI18nContext =
      await this.applicationTranslationCatalogService.getI18nContextByApplicationId(
        {
          applicationIds: findRecordExportApplicationIds({
            flatObjectMetadata,
            selectedFieldNames: nodeSelections.map(
              ({ fieldName }) => fieldName,
            ),
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }),
          locale: getRecordExportLocale(authContext),
          workspaceId: authContext.workspace.id,
        },
      );
    const i18n = this.i18nService.getI18nInstance(
      getRecordExportLocale(authContext),
    );
    const columns = buildRecordExportColumns(
      this.buildExportFieldsFromSelectionOrThrow({
        selections: toRecordExportSelections(nodeSelections),
        findField: buildRecordExportSelectedFieldFinder({
          flatObjectMetadata,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          translateField: (field) =>
            resolveEffectiveTranslatedFlatEntity({
              metadataName: 'fieldMetadata',
              flatEntity: field,
              i18nContext: getI18nContext(field.applicationId),
            }),
          labelAggregate: ({ aggregateOperation, aggregateFieldLabel }) =>
            isDefined(aggregateFieldLabel)
              ? getAggregateValueLabel({
                  aggregateOperation,
                  aggregateFieldLabel,
                  i18n,
                })
              : i18n._(getAggregateOperationLabel(aggregateOperation)),
        }),
      }),
    );
    const selectedFields = buildCommonSelectedFields({
      selectionKind: 'connection',
      fieldSelections,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    // A list cell ends with the count of the related records the server left out
    const listedRelationSelectionKeys = new Set(
      nodeSelections
        .filter(({ selections }) =>
          selections.some(({ fieldName }) => fieldName === 'edges'),
        )
        .map(computeSelectionKey),
    );

    return {
      columns,
      // The count is read separately, and every row starts with its id
      selectedFields: {
        ...selectedFields,
        fields: { ...selectedFields.fields, id: true },
        aggregates: [],
        relations: Object.fromEntries(
          Object.entries(selectedFields.relations).map(
            ([relationRecordKey, relation]) => [
              relationRecordKey,
              listedRelationSelectionKeys.has(relationRecordKey)
                ? {
                    ...relation,
                    selectedFields: {
                      ...relation.selectedFields,
                      aggregates: [
                        ...new Set([
                          ...relation.selectedFields.aggregates,
                          TOTAL_COUNT_GQL_FIELD_NAME,
                        ]),
                      ],
                    },
                  }
                : relation,
            ],
          ),
        ),
      },
      rowFormat: buildRecordExportRowFormat({
        nodeSelections,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      }),
      filter,
      orderBy,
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

  private buildExportFieldsFromSelectionOrThrow(
    selectionWithFinder: Parameters<
      typeof buildRecordExportFieldsFromSelection
    >[0],
  ) {
    try {
      return buildRecordExportFieldsFromSelection(selectionWithFinder);
    } catch (error) {
      if (error instanceof CustomError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }
  }

  private async buildContextFromFields({
    parameters,
    authContext,
    shouldIncludeInactiveFields,
  }: {
    parameters: Pick<
      RecordExportParameters,
      'objectMetadataId' | 'fieldMetadataIds' | 'filter' | 'orderBy'
    >;
    authContext: WorkspaceAuthContext;
    shouldIncludeInactiveFields: boolean;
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
    const rawFields = parameters.fieldMetadataIds.map((fieldMetadataId) => {
      const field = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityId: fieldMetadataId,
      });

      if (field.objectMetadataId !== flatObjectMetadata.id) {
        throw new BadRequestException(
          t`An export field is no longer available.`,
        );
      }

      return field;
    });
    const getI18nContext =
      await this.applicationTranslationCatalogService.getI18nContextByApplicationId(
        {
          applicationIds: rawFields.map((field) => field.applicationId),
          locale: getRecordExportLocale(authContext),
          workspaceId: authContext.workspace.id,
        },
      );
    const fields = rawFields.map((field) =>
      resolveEffectiveTranslatedFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: field,
        i18nContext: getI18nContext(field.applicationId),
      }),
    );
    if (
      !shouldIncludeInactiveFields &&
      fields.some((field) => !field.isActive)
    ) {
      throw new BadRequestException(t`An export field is no longer available.`);
    }
    const columns = buildRecordExportColumns(
      expandMorphRelationExportFields({
        fields,
        flatObjectMetadata,
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        shouldIncludeInactiveFields,
      }),
    );
    const selectedFieldsByName: CommonSelectedFields['fields'] = {};

    for (const column of columns) {
      if (isDefined(column.subFieldName)) {
        const subFields = selectedFieldsByName[column.fieldName];

        selectedFieldsByName[column.fieldName] = {
          ...(typeof subFields === 'object' ? subFields : {}),
          [column.subFieldName]: true,
        };
      } else {
        selectedFieldsByName[column.fieldName] = true;
      }
    }

    return {
      columns,
      selectedFields: {
        fields: selectedFieldsByName,
        aggregates: [],
        relations: {},
      },
      filter: parameters.filter,
      orderBy: parameters.orderBy,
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
}
