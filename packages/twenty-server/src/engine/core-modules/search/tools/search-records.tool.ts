import { isNonEmptyString } from '@sniptt/guards';
import { SEARCH_RECORDS_TOOL_NAME, ToolCategory } from 'twenty-shared/ai';
import { OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { SEARCH_RECORDS_TOOL_DEFAULT_LIMIT } from 'src/engine/core-modules/search/constants/search-records-tool-default-limit.constant';
import { SearchService } from 'src/engine/core-modules/search/services/search.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { buildExplicitObjectPermissionByObjectId } from 'src/engine/core-modules/tool-provider/utils/build-explicit-object-permission-by-object-id.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';

const searchRecordsInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1)
    .describe(
      'Text to look for, as typed in the search bar: a name, email, domain, phone number or other words of the record.',
    ),
  objectNames: z
    .array(z.string().min(1))
    .min(1)
    .optional()
    .describe(
      'Only search these objects, singular or plural (e.g. ["company", "person"]). Omit to search every searchable object.',
    ),
  limit: z
    .number()
    .int()
    .positive()
    .max(100)
    .default(SEARCH_RECORDS_TOOL_DEFAULT_LIMIT)
    .describe(
      `Maximum number of records to return (default: ${SEARCH_RECORDS_TOOL_DEFAULT_LIMIT}, max: 100).`,
    ),
  after: z
    .string()
    .min(1)
    .optional()
    .describe(
      'endCursor returned by a previous call with the same query and objects, to get the next matches.',
    ),
});

type SearchRecordsHit = {
  objectName: string;
  id: string;
  label: string;
  imageUrl?: string;
};

type SearchRecordsResult = {
  records: SearchRecordsHit[];
  hasNextPage: boolean;
  endCursor?: string;
};

const FAILURE_MESSAGE = 'Failed to search records';

@DefineTool({
  name: SEARCH_RECORDS_TOOL_NAME,
  category: ToolCategory.ACTION,
  icon: 'IconSearch',
  isReadOnly: true,
  accessPolicy: {
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: true,
      oauthClient: true,
      application: true,
    },
    requiredPermissionFlags: [],
  },
  description:
    "Search records across objects by text, like the app's search bar: names, emails, domains, phone numbers and other searchable fields. " +
    'Returns the best matches first, each with its objectName, id and label. ' +
    'Use it to find a record you know by name, whatever its object; use find_records for filters, sorting or counts.',
})
export class SearchRecordsTool extends BaseTool<
  typeof searchRecordsInputSchema
> {
  readonly inputSchema = searchRecordsInputSchema;

  constructor(
    private readonly searchService: SearchService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    input: { query, objectNames, limit, after },
    context: { workspaceId, authContext, explicitObjectGrants, locale },
  }: ToolExecuteArgs<typeof searchRecordsInputSchema>): Promise<
    ToolOutput<SearchRecordsResult>
  > {
    const principals = isDefined(authContext)
      ? await this.principalPermissionsReadService.resolvePermissionsPrincipals(
          { authContext },
        )
      : undefined;

    if (!isDefined(principals)) {
      return {
        success: false,
        message: FAILURE_MESSAGE,
        error: 'Searching records requires a caller with a role.',
      };
    }

    const [{ flatObjectMetadataMaps }, readableObjectMetadataIds] =
      await Promise.all([
        this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps'],
        }),
        this.recordPermissionsReadService.findObjectMetadataIdsWithReadableRecords(
          { principals },
        ),
      ]);

    const explicitPermissionByObjectId = isDefined(explicitObjectGrants)
      ? buildExplicitObjectPermissionByObjectId({
          explicitObjectGrants,
          flatObjectMetadataMaps,
        })
      : undefined;

    // Same objects as the search bar; the search service drops channel-constrained objects from an explicit inclusion list
    const searchableFlatObjects = Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (flatObject) =>
          flatObject.isSearchable &&
          resolveEffectiveFlatEntityProperty({
            metadataName: 'objectMetadata',
            flatEntity: flatObject,
            property: 'isActive',
          }) &&
          !OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS.includes(
            flatObject.nameSingular as (typeof OBJECTS_WITH_CHANNEL_VISIBILITY_CONSTRAINTS)[number],
          ) &&
          readableObjectMetadataIds.has(flatObject.id) &&
          (!isDefined(explicitPermissionByObjectId) ||
            (explicitPermissionByObjectId.get(flatObject.id)
              ?.canReadObjectRecords ??
              false)),
      );

    const unknownObjectNames = (objectNames ?? []).filter(
      (objectName) =>
        !searchableFlatObjects.some(
          ({ nameSingular, namePlural }) =>
            objectName === nameSingular || objectName === namePlural,
        ),
    );

    if (unknownObjectNames.length > 0) {
      return {
        success: false,
        message: `Cannot search ${unknownObjectNames.join(', ')}`,
        error: `Not a searchable object you can read: ${unknownObjectNames.join(', ')}. Searchable objects: ${searchableFlatObjects
          .map(({ nameSingular }) => nameSingular)
          .sort()
          .join(', ')}.`,
      };
    }

    const includedObjectNameSingulars = searchableFlatObjects
      .filter(
        ({ nameSingular, namePlural }) =>
          !isDefined(objectNames) ||
          objectNames.includes(nameSingular) ||
          objectNames.includes(namePlural),
      )
      .map(({ nameSingular }) => nameSingular);

    // The search service treats an empty inclusion list as "every searchable object"
    if (includedObjectNameSingulars.length === 0) {
      return {
        success: true,
        message: 'No searchable object to search',
        result: { records: [], hasNextPage: false },
      };
    }

    const { edges, pageInfo } = await this.searchService.search({
      workspaceId,
      searchInput: query,
      limit,
      includedObjectNameSingulars,
      after,
      locale,
    });

    const records = edges.map(
      ({ node }): SearchRecordsHit => ({
        objectName: node.objectNameSingular,
        id: node.recordId,
        label: node.label,
        ...(isNonEmptyString(node.imageUrl) && { imageUrl: node.imageUrl }),
      }),
    );

    return {
      success: true,
      message: `Found ${records.length} record(s) matching "${query}"`,
      result: {
        records,
        hasNextPage: pageInfo.hasNextPage,
        ...(pageInfo.hasNextPage &&
          isNonEmptyString(pageInfo.endCursor) && {
            endCursor: pageInfo.endCursor,
          }),
      },
      recordReferences: records.map(({ objectName, id, label }) => ({
        objectNameSingular: objectName,
        recordId: id,
        displayName: label,
      })),
    };
  }
}
