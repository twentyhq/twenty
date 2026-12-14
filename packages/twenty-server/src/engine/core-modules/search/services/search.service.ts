import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import chunk from 'lodash.chunk';
import { OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS } from 'twenty-shared/constants';
import {
  compositeTypeDefinitions,
  FieldMetadataType,
  FileFolder,
  ObjectRecord,
} from 'twenty-shared/types';
import {
  escapeForIlike,
  getLinkFaviconUrl,
  isDefined,
} from 'twenty-shared/utils';
import { Brackets, type ObjectLiteral } from 'typeorm';

import { type APP_LOCALES } from 'twenty-shared/translations';

import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { encodeCursorData } from 'src/engine/api/common/utils/cursors.util';
import { isQueryCanceledError } from 'src/engine/api/graphql/workspace-query-runner/utils/is-query-canceled-error.util';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { extractFileIdFromUrl } from 'src/engine/core-modules/file/files-field/utils/extract-file-id-from-url.util';
import { OTHER_STANDARD_OBJECT_SEARCH_RANK } from 'src/engine/core-modules/search/constants/standard-objects-search-rank.constant';
import { type ObjectRecordFilterInput } from 'src/engine/core-modules/search/dtos/object-record-filter-input';
import { type SearchArgs } from 'src/engine/core-modules/search/dtos/search-args';
import { type SearchRecordDTO } from 'src/engine/core-modules/search/dtos/search-record.dto';
import { type SearchResultConnectionDTO } from 'src/engine/core-modules/search/dtos/search-result-connection.dto';
import { type SearchResultEdgeDTO } from 'src/engine/core-modules/search/dtos/search-result-edge.dto';
import {
  SearchException,
  SearchExceptionCode,
} from 'src/engine/core-modules/search/exceptions/search.exception';
import { type LabelIdentifierValues } from 'src/engine/core-modules/search/types/label-identifier-values.type';
import { type RecordsWithObjectMetadataItem } from 'src/engine/core-modules/search/types/records-with-object-metadata-item.type';
import { type SearchCursor } from 'src/engine/core-modules/search/types/search-cursor.type';
import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';
import { buildCompareSearchRecords } from 'src/engine/core-modules/search/utils/compare-search-records';
import { buildLabelIdentifierKeysetCondition } from 'src/engine/core-modules/search/utils/build-label-identifier-keyset-condition';
import { buildLabelIdentifierSortExpressions } from 'src/engine/core-modules/search/utils/build-label-identifier-sort-expressions';
import { decodeSearchCursorOrThrow } from 'src/engine/core-modules/search/utils/decode-search-cursor-or-throw';
import { formatSearchTerms } from 'src/engine/core-modules/search/utils/format-search-terms';
import { getSearchObjectRank } from 'src/engine/core-modules/search/utils/get-search-object-rank';
import { hasCjkCharacters } from 'src/engine/core-modules/search/utils/has-cjk-characters';
import { hasSearchVectorField } from 'src/engine/core-modules/search/utils/has-search-vector-field';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { computeCompositeColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-column-name.util';
import { isCompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/utils/is-composite-field-metadata-type.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getEffectiveImageIdentifierFieldMetadataId } from 'src/engine/metadata-modules/object-metadata/utils/get-effective-image-identifier-field-metadata-id.util';
import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';
import { resolveEffectiveEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-entity-property.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

const OBJECT_METADATA_ITEMS_CHUNK_SIZE = 5;

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly fileUrlService: FileUrlService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async search({
    workspaceId,
    searchInput,
    limit,
    filter,
    includedObjectNameSingulars,
    excludedObjectNameSingulars,
    after,
    loaders,
    locale,
  }: {
    workspaceId: string;
    loaders?: IDataloaders;
    locale: keyof typeof APP_LOCALES | undefined;
  } & SearchArgs): Promise<SearchResultConnectionDTO> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    const flatObjectMetadatas = Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    ).filter(isDefined);

    const searchObjectRankByNameSingular = new Map<string, SearchObjectRank>(
      flatObjectMetadatas.map((flatObjectMetadata) => [
        flatObjectMetadata.nameSingular,
        getSearchObjectRank(flatObjectMetadata),
      ]),
    );

    const filteredObjectMetadataItems = this.filterObjectMetadataItems({
      flatObjectMetadatas,
      includedObjectNameSingulars: includedObjectNameSingulars ?? [],
      excludedObjectNameSingulars: excludedObjectNameSingulars ?? [],
    });

    const allRecordsWithObjectMetadataItems =
      await this.getAllRecordsWithObjectMetadataItems({
        flatObjectMetadatas: filteredObjectMetadataItems,
        flatFieldMetadataMaps,
        searchObjectRankByNameSingular,
        searchInput,
        limit,
        filter,
        includedObjectNameSingulars,
        excludedObjectNameSingulars,
        after,
      });

    return await this.computeSearchObjectResults({
      recordsWithObjectMetadataItems: allRecordsWithObjectMetadataItems,
      searchObjectRankByNameSingular,
      flatFieldMetadataMaps,
      workspaceId,
      limit,
      loaders,
      locale,
    });
  }

  async getAllRecordsWithObjectMetadataItems({
    flatObjectMetadatas,
    flatFieldMetadataMaps,
    searchObjectRankByNameSingular,
    includedObjectNameSingulars,
    excludedObjectNameSingulars,
    searchInput,
    limit,
    filter,
    after,
  }: {
    flatObjectMetadatas: FlatObjectMetadata[];
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    searchObjectRankByNameSingular: Map<string, SearchObjectRank>;
  } & SearchArgs) {
    const filteredObjectMetadataItems = this.filterObjectMetadataItems({
      flatObjectMetadatas,
      includedObjectNameSingulars: includedObjectNameSingulars ?? [],
      excludedObjectNameSingulars: excludedObjectNameSingulars ?? [],
    }).filter((flatObjectMetadata) =>
      hasSearchVectorField({ flatObjectMetadata, flatFieldMetadataMaps }),
    );

    const allRecordsWithObjectMetadataItems: RecordsWithObjectMetadataItem[] =
      [];

    const filteredObjectMetadataItemsChunks = chunk(
      filteredObjectMetadataItems,
      OBJECT_METADATA_ITEMS_CHUNK_SIZE,
    );

    for (const objectMetadataItemChunk of filteredObjectMetadataItemsChunks) {
      const recordsWithObjectMetadataItems = await Promise.all(
        objectMetadataItemChunk.map(async (flatObjectMetadata) => {
          return this.workspaceOrmManager.executeInWorkspaceContext(
            async () => {
              const repository =
                this.workspaceOrmManager.getRepository<ObjectRecord>(
                  flatObjectMetadata.nameSingular,
                  { useReplica: true },
                );

              return {
                objectMetadataItem: flatObjectMetadata,
                records: await this.buildSearchQueryAndGetRecordsWithFallback({
                  entityManager: repository,
                  flatObjectMetadata,
                  flatFieldMetadataMaps,
                  searchObjectRankByNameSingular,
                  searchInput,
                  searchTerms: formatSearchTerms(searchInput, 'and'),
                  searchTermsOr: formatSearchTerms(searchInput, 'or'),
                  limit: limit as number,
                  filter: filter ?? ({} as ObjectRecordFilter),
                  after,
                }),
              };
            },
          );
        }),
      );

      allRecordsWithObjectMetadataItems.push(...recordsWithObjectMetadataItems);
    }

    return allRecordsWithObjectMetadataItems;
  }

  filterObjectMetadataItems({
    flatObjectMetadatas,
    includedObjectNameSingulars,
    excludedObjectNameSingulars,
  }: {
    flatObjectMetadatas: FlatObjectMetadata[];
    includedObjectNameSingulars: string[];
    excludedObjectNameSingulars: string[];
  }) {
    const hasExplicitInclusion = includedObjectNameSingulars.length > 0;

    return flatObjectMetadatas.filter((flatObjectMetadata) => {
      const { nameSingular, isSearchable } = flatObjectMetadata;

      if (
        !resolveEffectiveFlatEntityProperty({
          metadataName: 'objectMetadata',
          flatEntity: flatObjectMetadata,
          property: 'isActive',
        })
      ) {
        return false;
      }

      if (hasExplicitInclusion) {
        if (
          OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS.includes(
            nameSingular as (typeof OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS)[number],
          )
        ) {
          return false;
        }

        return (
          includedObjectNameSingulars.includes(nameSingular) &&
          !excludedObjectNameSingulars.includes(nameSingular)
        );
      }

      if (!isSearchable) {
        return false;
      }

      if (excludedObjectNameSingulars.includes(nameSingular)) {
        return false;
      }

      return true;
    });
  }

  // The simple text search config does not segment CJK, so fall back to substring matching.
  async buildSearchQueryAndGetRecordsWithFallback<
    Entity extends ObjectLiteral,
  >({
    entityManager,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    searchObjectRankByNameSingular,
    searchInput,
    searchTerms,
    searchTermsOr,
    limit,
    filter,
    after,
  }: {
    entityManager: WorkspaceRepository<Entity>;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    searchObjectRankByNameSingular: Map<string, SearchObjectRank>;
    searchInput: string;
    searchTerms: string;
    searchTermsOr: string;
    limit: number;
    filter: ObjectRecordFilterInput;
    after?: string;
  }) {
    const tsvectorResults = await this.buildSearchQueryAndGetRecords({
      entityManager,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      searchObjectRankByNameSingular,
      searchTerms,
      searchTermsOr,
      limit,
      filter,
      after,
    });

    if (
      tsvectorResults.length > 0 ||
      !hasCjkCharacters(searchInput) ||
      isDefined(after)
    ) {
      return tsvectorResults;
    }

    const fallbackResults = await this.buildIlikeFallbackQuery({
      entityManager,
      flatObjectMetadata,
      flatFieldMetadataMaps,
      searchInput,
      limit: limit + 1,
      filter,
    });

    return [...tsvectorResults, ...fallbackResults];
  }

  async buildSearchQueryAndGetRecords<Entity extends ObjectLiteral>({
    entityManager,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    searchObjectRankByNameSingular,
    searchTerms,
    searchTermsOr,
    limit,
    filter,
    after,
  }: {
    entityManager: WorkspaceRepository<Entity>;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    searchObjectRankByNameSingular: Map<string, SearchObjectRank>;
    searchTerms: string;
    searchTermsOr: string;
    limit: number;
    filter: ObjectRecordFilterInput;
    after?: string;
  }) {
    const cursor = isNonEmptyString(after)
      ? decodeSearchCursorOrThrow(after)
      : undefined;

    const objectRank = getSearchObjectRank(flatObjectMetadata);

    const cursorObjectRank = isDefined(cursor)
      ? (searchObjectRankByNameSingular.get(cursor.lastObjectNameSingular) ??
        OTHER_STANDARD_OBJECT_SEARCH_RANK)
      : undefined;

    if (
      isDefined(cursorObjectRank) &&
      objectRank.groupRank > cursorObjectRank.groupRank
    ) {
      return [];
    }

    const queryBuilder = entityManager.createQueryBuilder(
      flatObjectMetadata.nameSingular,
    );

    const { flatObjectMetadataMaps } = entityManager.internalContext;

    const queryParser = new CommonQueryParser({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    queryParser.applyFilterToBuilder({
      queryBuilder,
      objectNameSingular: flatObjectMetadata.nameSingular,
      recordFilter: filter,
    });

    queryParser.applyDeletedAtToBuilder({ queryBuilder, recordFilter: filter });

    const imageIdentifierColumns = this.getImageIdentifierColumns(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );

    const labelIdentifierColumns = this.getLabelIdentifierColumns(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );

    const fieldsToSelect = [
      'id',
      ...labelIdentifierColumns,
      ...imageIdentifierColumns,
    ];

    // Ranks tie on most rows (all rows without search terms), so break ties by label like findMany.
    const labelIdentifierSortExpressions = buildLabelIdentifierSortExpressions({
      objectNameSingular: flatObjectMetadata.nameSingular,
      labelIdentifierColumns,
    });

    const tsRankCDExpr = `ts_rank_cd("${SEARCH_VECTOR_FIELD.name}", to_tsquery('simple', public.unaccent_immutable(:searchTerms)))`;

    const tsRankExpr = `ts_rank("${SEARCH_VECTOR_FIELD.name}", to_tsquery('simple', public.unaccent_immutable(:searchTermsOr)))`;

    const cursorWhereCondition =
      isDefined(cursor) &&
      isDefined(cursorObjectRank) &&
      objectRank.groupRank === cursorObjectRank.groupRank
        ? this.computeCursorWhereCondition({
            cursor,
            objectNameSingular: flatObjectMetadata.nameSingular,
            objectPriorityRank: objectRank.priorityRank,
            cursorObjectPriorityRank: cursorObjectRank.priorityRank,
            tsRankExpr,
            tsRankCDExpr,
            labelIdentifierSortExpressions,
          })
        : undefined;

    const [firstField, ...remainingFields] = fieldsToSelect;

    queryBuilder.select(
      `"${flatObjectMetadata.nameSingular}"."${firstField}"`,
      firstField,
    );

    for (const field of remainingFields) {
      queryBuilder.addSelect(
        `"${flatObjectMetadata.nameSingular}"."${field}"`,
        field,
      );
    }

    queryBuilder
      .addSelect(tsRankCDExpr, 'tsRankCD')
      .addSelect(tsRankExpr, 'tsRank');

    if (isNonEmptyString(searchTerms)) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where(
            `"${SEARCH_VECTOR_FIELD.name}" @@ to_tsquery('simple', public.unaccent_immutable(:searchTerms))`,
            { searchTerms },
          ).orWhere(
            `"${SEARCH_VECTOR_FIELD.name}" @@ to_tsquery('simple', public.unaccent_immutable(:searchTermsOr))`,
            { searchTermsOr },
          );
        }),
      );
    } else {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where(`"${SEARCH_VECTOR_FIELD.name}" IS NOT NULL`);
        }),
      );
    }

    if (cursorWhereCondition) {
      queryBuilder.andWhere(cursorWhereCondition);
    }

    queryBuilder.orderBy(tsRankCDExpr, 'DESC').addOrderBy(tsRankExpr, 'DESC');

    for (const expression of labelIdentifierSortExpressions) {
      queryBuilder.addOrderBy(expression, 'ASC');
    }

    return await queryBuilder
      .addOrderBy('id', 'ASC', 'NULLS FIRST')
      .setParameter('searchTerms', searchTerms)
      .setParameter('searchTermsOr', searchTermsOr)
      .take(limit + 1)
      .getRawMany<ObjectRecord & { tsRank: number; tsRankCD: number }>();
  }

  private async buildIlikeFallbackQuery<Entity extends ObjectLiteral>({
    entityManager,
    flatObjectMetadata,
    flatFieldMetadataMaps,
    searchInput,
    limit,
    filter,
  }: {
    entityManager: WorkspaceRepository<Entity>;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    searchInput: string;
    limit: number;
    filter: ObjectRecordFilterInput;
  }) {
    const timeoutMs = this.twentyConfigService.get(
      'SEARCH_ILIKE_FALLBACK_TIMEOUT_MS',
    );

    try {
      return await this.workspaceOrmManager.runInWorkspaceTransaction(
        async (transactionScope) => {
          await transactionScope.executeRawQuery(
            `SELECT set_config('statement_timeout', $1, true)`,
            [String(timeoutMs)],
          );

          const repository = transactionScope.getRepository<Entity>(
            flatObjectMetadata.nameSingular,
          );

          const queryBuilder = repository.createQueryBuilder(
            flatObjectMetadata.nameSingular,
          );

          const { flatObjectMetadataMaps } = repository.internalContext;

          const queryParser = new CommonQueryParser({
            flatObjectMetadata,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          });

          queryParser.applyFilterToBuilder({
            queryBuilder,
            objectNameSingular: flatObjectMetadata.nameSingular,
            recordFilter: filter,
          });

          queryParser.applyDeletedAtToBuilder({
            queryBuilder,
            recordFilter: filter,
          });

          const imageIdentifierColumns = this.getImageIdentifierColumns(
            flatObjectMetadata,
            flatFieldMetadataMaps,
          );

          const fieldsToSelect = [
            'id',
            ...this.getLabelIdentifierColumns(
              flatObjectMetadata,
              flatFieldMetadataMaps,
            ),
            ...imageIdentifierColumns,
          ];

          const [firstField, ...remainingFields] = fieldsToSelect;

          queryBuilder.select(
            `"${flatObjectMetadata.nameSingular}"."${firstField}"`,
            firstField,
          );

          for (const field of remainingFields) {
            queryBuilder.addSelect(
              `"${flatObjectMetadata.nameSingular}"."${field}"`,
              field,
            );
          }

          const searchWords = searchInput
            .trim()
            .split(/\s+/)
            .filter(isNonEmptyString);

          searchWords.forEach((word, index) => {
            const paramName = `ilikeFallback${index}`;

            queryBuilder.andWhere(
              `public.unaccent_immutable("${SEARCH_VECTOR_FIELD.name}"::text) ILIKE public.unaccent_immutable(:${paramName})`,
              { [paramName]: `%${escapeForIlike(word)}%` },
            );
          });

          const rawResults = await queryBuilder
            .orderBy(`"${flatObjectMetadata.nameSingular}"."id"`, 'ASC')
            .take(limit)
            .getRawMany<ObjectRecord>();

          return rawResults.map((record) => ({
            ...record,
            tsRankCD: 0,
            tsRank: 0,
          }));
        },
      );
    } catch (error) {
      if (isQueryCanceledError(error)) {
        this.logger.warn(
          `Search ILIKE fallback exceeded ${timeoutMs}ms timeout`,
          {
            workspaceId: entityManager.internalContext.workspaceId,
            objectNameSingular: flatObjectMetadata.nameSingular,
            searchInputLength: searchInput.length,
          },
        );

        return [];
      }

      throw error;
    }
  }

  computeCursorWhereCondition({
    cursor,
    objectNameSingular,
    objectPriorityRank,
    cursorObjectPriorityRank,
    tsRankExpr,
    tsRankCDExpr,
    labelIdentifierSortExpressions,
  }: {
    cursor: SearchCursor;
    objectNameSingular: string;
    objectPriorityRank: number;
    cursorObjectPriorityRank: number;
    tsRankExpr: string;
    tsRankCDExpr: string;
    labelIdentifierSortExpressions: string[];
  }) {
    const {
      lastRanks,
      lastObjectNameSingular,
      lastRecordId,
      lastLabelIdentifierValues,
    } = cursor;

    const isCursorObject = objectNameSingular === lastObjectNameSingular;

    const shouldIncludeRankTies =
      isCursorObject ||
      objectPriorityRank < cursorObjectPriorityRank ||
      (objectPriorityRank === cursorObjectPriorityRank &&
        objectNameSingular > lastObjectNameSingular);

    return new Brackets((qb) => {
      qb.where(`${tsRankCDExpr} < :tsRankCDLt`, {
        tsRankCDLt: lastRanks.tsRankCD,
      }).orWhere(
        new Brackets((inner) => {
          inner.andWhere(`${tsRankCDExpr} = :tsRankCDEq`, {
            tsRankCDEq: lastRanks.tsRankCD,
          });
          inner.andWhere(`${tsRankExpr} < :tsRankLt`, {
            tsRankLt: lastRanks.tsRank,
          });
        }),
      );

      if (!shouldIncludeRankTies) {
        return;
      }

      qb.orWhere(
        new Brackets((inner) => {
          inner.andWhere(`${tsRankCDExpr} = :tsRankCDEq`, {
            tsRankCDEq: lastRanks.tsRankCD,
          });
          inner.andWhere(`${tsRankExpr} = :tsRankEq`, {
            tsRankEq: lastRanks.tsRank,
          });

          if (!isCursorObject) {
            return;
          }

          const labelIdentifierKeysetCondition =
            buildLabelIdentifierKeysetCondition({
              objectNameSingular,
              labelIdentifierSortExpressions,
              lastLabelIdentifierValues: lastLabelIdentifierValues ?? [],
              lastRecordId,
            });

          if (isDefined(labelIdentifierKeysetCondition)) {
            inner.andWhere(
              labelIdentifierKeysetCondition.condition,
              labelIdentifierKeysetCondition.parameters,
            );

            return;
          }

          inner.andWhere('id > :lastRecordId', { lastRecordId });
        }),
      );
    });
  }

  getLabelIdentifierColumns(
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
  ) {
    if (!flatObjectMetadata.labelIdentifierFieldMetadataId) {
      throw new SearchException(
        'Label identifier field not found',
        SearchExceptionCode.LABEL_IDENTIFIER_FIELD_NOT_FOUND,
      );
    }

    const labelIdentifierField = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatObjectMetadata.labelIdentifierFieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(labelIdentifierField)) {
      throw new SearchException(
        'Label identifier field not found',
        SearchExceptionCode.LABEL_IDENTIFIER_FIELD_NOT_FOUND,
      );
    }

    if (labelIdentifierField.type === FieldMetadataType.FULL_NAME) {
      return [
        `${labelIdentifierField.name}FirstName`,
        `${labelIdentifierField.name}LastName`,
      ];
    }

    return [labelIdentifierField.name];
  }

  getLabelIdentifierValue(
    record: ObjectRecord,
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
  ): string {
    const labelIdentifierFields = this.getLabelIdentifierColumns(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );

    return labelIdentifierFields.map((field) => record[field]).join(' ');
  }

  private getEffectiveImageIdentifierFieldMetadata(
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
  ): FlatFieldMetadata | undefined {
    const imageIdentifierFieldMetadataId =
      getEffectiveImageIdentifierFieldMetadataId(flatObjectMetadata);

    if (!isDefined(imageIdentifierFieldMetadataId)) {
      return undefined;
    }

    return findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: imageIdentifierFieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });
  }

  getImageIdentifierColumns(
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
  ): string[] {
    if (flatObjectMetadata.nameSingular === 'workspaceMember') {
      return ['avatarUrl'];
    }

    const imageIdentifierField = this.getEffectiveImageIdentifierFieldMetadata(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );

    if (!isDefined(imageIdentifierField)) {
      return [];
    }

    const imageIdentifierCompositeType = isCompositeFieldMetadataType(
      imageIdentifierField.type,
    )
      ? compositeTypeDefinitions.get(imageIdentifierField.type)
      : undefined;

    if (isDefined(imageIdentifierCompositeType)) {
      return imageIdentifierCompositeType.properties
        .filter(
          (compositeProperty) => compositeProperty.name === 'primaryLinkUrl',
        )
        .map((compositeProperty) =>
          computeCompositeColumnName(
            imageIdentifierField.name,
            compositeProperty,
          ),
        );
    }

    return [imageIdentifierField.name];
  }

  private async getImageUrlWithToken(
    avatarFileId: string,
    fileFolder: FileFolder,
    workspaceId: string,
  ): Promise<string> {
    return this.fileUrlService.signFileByIdUrl({
      fileId: avatarFileId,
      workspaceId,
      fileFolder,
    });
  }

  async getImageIdentifierValue(
    record: ObjectRecord,
    flatObjectMetadata: FlatObjectMetadata,
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
    workspaceId: string,
  ): Promise<string> {
    if (flatObjectMetadata.nameSingular === 'workspaceMember') {
      const avatarFileId = extractFileIdFromUrl(
        record.avatarUrl,
        FileFolder.CorePicture,
      );

      if (!isDefined(avatarFileId)) {
        return '';
      }

      return this.getImageUrlWithToken(
        avatarFileId,
        FileFolder.CorePicture,
        workspaceId,
      );
    }

    const imageIdentifierField = this.getEffectiveImageIdentifierFieldMetadata(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );

    if (!isDefined(imageIdentifierField)) {
      return '';
    }

    switch (imageIdentifierField.type) {
      case FieldMetadataType.FILES: {
        const avatarFileId = record[imageIdentifierField.name]?.[0]?.fileId;

        if (!isNonEmptyString(avatarFileId)) {
          return '';
        }

        return this.getImageUrlWithToken(
          avatarFileId,
          FileFolder.FilesField,
          workspaceId,
        );
      }
      case FieldMetadataType.LINKS: {
        if (!this.twentyConfigService.get('ALLOW_REQUESTS_TO_TWENTY_ICONS')) {
          return '';
        }

        const primaryLinkUrlProperty = compositeTypeDefinitions
          .get(FieldMetadataType.LINKS)
          ?.properties.find((property) => property.name === 'primaryLinkUrl');

        if (!isDefined(primaryLinkUrlProperty)) {
          return '';
        }

        const primaryLinkUrl =
          record[
            computeCompositeColumnName(
              imageIdentifierField.name,
              primaryLinkUrlProperty,
            )
          ];

        return isNonEmptyString(primaryLinkUrl)
          ? getLinkFaviconUrl(primaryLinkUrl) || ''
          : '';
      }
      default: {
        return '';
      }
    }
  }

  computeEdges({
    sortedRecords,
    labelIdentifierValuesBySearchRecord,
  }: {
    sortedRecords: SearchRecordDTO[];
    labelIdentifierValuesBySearchRecord: Map<
      SearchRecordDTO,
      LabelIdentifierValues
    >;
  }): SearchResultEdgeDTO[] {
    return sortedRecords.map((record) => {
      const cursor: SearchCursor = {
        lastRanks: { tsRankCD: record.tsRankCD, tsRank: record.tsRank },
        lastObjectNameSingular: record.objectNameSingular,
        lastRecordId: record.recordId,
        lastLabelIdentifierValues:
          labelIdentifierValuesBySearchRecord.get(record),
      };

      return { node: record, cursor: encodeCursorData(cursor) };
    });
  }

  async computeSearchObjectResults({
    recordsWithObjectMetadataItems,
    searchObjectRankByNameSingular,
    flatFieldMetadataMaps,
    workspaceId,
    limit,
    loaders,
    locale,
  }: {
    recordsWithObjectMetadataItems: RecordsWithObjectMetadataItem[];
    searchObjectRankByNameSingular: Map<string, SearchObjectRank>;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
    workspaceId: string;
    limit: number;
    loaders?: IDataloaders;
    locale: keyof typeof APP_LOCALES | undefined;
  }): Promise<SearchResultConnectionDTO> {
    const labelIdentifierValuesBySearchRecord = new Map<
      SearchRecordDTO,
      LabelIdentifierValues
    >();

    const objectLabelSingularByObjectMetadataId = new Map(
      await Promise.all(
        recordsWithObjectMetadataItems.map(
          async ({ objectMetadataItem }) =>
            [
              objectMetadataItem.id,
              resolveEffectiveEntityProperty({
                metadataName: 'objectMetadata',
                baseValue: objectMetadataItem.labelSingular,
                overrides: objectMetadataItem.overrides,
                property: 'labelSingular',
                i18nContext:
                  await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
                    {
                      applicationId:
                        objectMetadataItem.applicationId ?? undefined,
                      loaders,
                      locale,
                      workspaceId,
                    },
                  ),
              }),
            ] as const,
        ),
      ),
    );

    const recordPromises = recordsWithObjectMetadataItems.flatMap(
      ({ objectMetadataItem, records }) => {
        return records.map(async (record) => {
          const searchRecord: SearchRecordDTO = {
            recordId: record.id,
            objectNameSingular: objectMetadataItem.nameSingular,
            objectLabelSingular:
              objectLabelSingularByObjectMetadataId.get(
                objectMetadataItem.id,
              ) ?? objectMetadataItem.labelSingular,
            label: this.getLabelIdentifierValue(
              record,
              objectMetadataItem,
              flatFieldMetadataMaps,
            ),
            imageUrl: await this.getImageIdentifierValue(
              record,
              objectMetadataItem,
              flatFieldMetadataMaps,
              workspaceId,
            ),
            tsRankCD: record.tsRankCD,
            tsRank: record.tsRank,
          };

          labelIdentifierValuesBySearchRecord.set(
            searchRecord,
            this.getLabelIdentifierColumns(
              objectMetadataItem,
              flatFieldMetadataMaps,
            ).map((column) =>
              isDefined(record[column]) ? String(record[column]) : null,
            ),
          );

          return searchRecord;
        });
      },
    );
    const searchRecords = await Promise.all(recordPromises);

    const sortedRecords = searchRecords
      .sort(buildCompareSearchRecords(searchObjectRankByNameSingular))
      .slice(0, limit);

    const hasNextPage = searchRecords.length > limit;

    const recordEdges = this.computeEdges({
      sortedRecords,
      labelIdentifierValuesBySearchRecord,
    });

    if (recordEdges.length === 0) {
      return { edges: [], pageInfo: { endCursor: null, hasNextPage } };
    }

    const lastRecordEdge = recordEdges[recordEdges.length - 1];

    return {
      edges: recordEdges,
      pageInfo: { endCursor: lastRecordEdge.cursor, hasNextPage },
    };
  }
}
