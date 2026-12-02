import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { SearchService } from 'src/engine/core-modules/search/services/search.service';
import { SearchRecordsTool } from 'src/engine/core-modules/search/tools/search-records.tool';
import { buildToolInputJsonSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/build-tool-input-json-schema-or-throw.util';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const COMPANY_RECORD_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const PERSON_RECORD_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';

const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;

const buildFlatObject = ({
  id,
  nameSingular,
  namePlural,
  isSearchable = true,
  isActive = true,
}: {
  id: string;
  nameSingular: string;
  namePlural: string;
  isSearchable?: boolean;
  isActive?: boolean;
}) =>
  ({
    id,
    universalIdentifier: `universal-${id}`,
    nameSingular,
    namePlural,
    isSearchable,
    isActive,
  }) as FlatObjectMetadata;

const FLAT_OBJECTS = [
  buildFlatObject({
    id: 'company-id',
    nameSingular: 'company',
    namePlural: 'companies',
  }),
  buildFlatObject({
    id: 'person-id',
    nameSingular: 'person',
    namePlural: 'people',
  }),
  buildFlatObject({
    id: 'opportunity-id',
    nameSingular: 'opportunity',
    namePlural: 'opportunities',
  }),
  buildFlatObject({
    id: 'note-target-id',
    nameSingular: 'noteTarget',
    namePlural: 'noteTargets',
    isSearchable: false,
  }),
  buildFlatObject({
    id: 'archived-id',
    nameSingular: 'archived',
    namePlural: 'archiveds',
    isActive: false,
  }),
  buildFlatObject({
    id: 'message-id',
    nameSingular: 'message',
    namePlural: 'messages',
  }),
];

const buildTool = ({
  readableObjectMetadataIds = [
    'company-id',
    'person-id',
    'note-target-id',
    'archived-id',
    'message-id',
  ],
  hasRole = true,
}: {
  readableObjectMetadataIds?: string[];
  hasRole?: boolean;
} = {}) => {
  const searchService = {
    filterObjectMetadataItems:
      SearchService.prototype.filterObjectMetadataItems,
    search: jest.fn().mockResolvedValue({
      edges: [
        {
          node: {
            recordId: COMPANY_RECORD_ID,
            objectNameSingular: 'company',
            objectLabelSingular: 'Company',
            label: 'Acme',
            imageUrl: 'https://twenty-icons.com/acme.com',
            tsRankCD: 0.2,
            tsRank: 0.1,
          },
          cursor: 'cursor-1',
        },
        {
          node: {
            recordId: PERSON_RECORD_ID,
            objectNameSingular: 'person',
            objectLabelSingular: 'Person',
            label: 'Ada Acme',
            imageUrl: '',
            tsRankCD: 0.1,
            tsRank: 0.1,
          },
          cursor: 'cursor-2',
        },
      ],
      pageInfo: { endCursor: 'cursor-2', hasNextPage: true },
    }),
  };

  const tool = new SearchRecordsTool(
    searchService as unknown as SearchService,
    {
      resolvePermissionsPrincipals: jest
        .fn()
        .mockResolvedValue(hasRole ? { roleIds: ['role-id'] } : undefined),
    } as unknown as PrincipalPermissionsReadService,
    {
      findObjectMetadataIdsWithReadableRecords: jest
        .fn()
        .mockResolvedValue(new Set(readableObjectMetadataIds)),
    } as unknown as RecordPermissionsReadService,
    {
      getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
        flatObjectMetadataMaps: {
          byUniversalIdentifier: Object.fromEntries(
            FLAT_OBJECTS.map((flatObject) => [
              flatObject.universalIdentifier,
              flatObject,
            ]),
          ),
        },
      }),
    } as unknown as WorkspaceManyOrAllFlatEntityMapsCacheService,
  );

  return { tool, searchService };
};

const parseInput = async (tool: SearchRecordsTool, input: unknown) =>
  tool.inputSchema.safeParseAsync(input);

describe('SearchRecordsTool', () => {
  describe('input', () => {
    it('should convert to a JSON schema for MCP clients', () => {
      const { tool } = buildTool();

      expect(() =>
        buildToolInputJsonSchemaOrThrow({
          toolName: 'search_records',
          inputSchema: tool.inputSchema,
        }),
      ).not.toThrow();
    });

    it('should default the limit and trim the query', async () => {
      const { tool } = buildTool();

      const parsed = await parseInput(tool, { query: '  Acme ' });

      expect(parsed.success && parsed.data).toEqual({
        query: 'Acme',
        limit: 10,
      });
    });

    it.each([
      { query: '' },
      { query: '   ' },
      {},
      { query: 'Acme', limit: 0 },
      { query: 'Acme', limit: 101 },
      { query: 'Acme', objectNames: [] },
    ])('should refuse %j', async (input) => {
      const { tool } = buildTool();

      expect((await parseInput(tool, input)).success).toBe(false);
    });
  });

  describe('execute', () => {
    it('should search only the searchable objects the caller can read', async () => {
      const { tool, searchService } = buildTool();

      await tool.execute({
        input: { query: 'Acme', limit: 10 },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(searchService.search).toHaveBeenCalledTimes(1);
      expect(searchService.search).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: WORKSPACE_ID,
          searchInput: 'Acme',
          limit: 10,
          includedObjectNameSingulars: ['company', 'person'],
        }),
      );
    });

    it('should return compact ranked hits with record references', async () => {
      const { tool } = buildTool();

      const output = await tool.execute({
        input: { query: 'Acme', limit: 10 },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(output).toEqual({
        success: true,
        message: 'Found 2 record(s) matching "Acme"',
        result: {
          records: [
            {
              objectName: 'company',
              id: COMPANY_RECORD_ID,
              label: 'Acme',
              imageUrl: 'https://twenty-icons.com/acme.com',
            },
            { objectName: 'person', id: PERSON_RECORD_ID, label: 'Ada Acme' },
          ],
          hasNextPage: true,
          endCursor: 'cursor-2',
        },
        recordReferences: [
          {
            objectNameSingular: 'company',
            recordId: COMPANY_RECORD_ID,
            displayName: 'Acme',
          },
          {
            objectNameSingular: 'person',
            recordId: PERSON_RECORD_ID,
            displayName: 'Ada Acme',
          },
        ],
      });
    });

    it('should continue a search from the cursor of a previous call', async () => {
      const { tool, searchService } = buildTool();

      await tool.execute({
        input: { query: 'Acme', limit: 10, after: 'cursor-2' },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(searchService.search).toHaveBeenCalledTimes(1);
      expect(searchService.search).toHaveBeenCalledWith(
        expect.objectContaining({ searchInput: 'Acme', after: 'cursor-2' }),
      );
    });

    it('should restrict the search to the objects named in singular or plural', async () => {
      const { tool, searchService } = buildTool();

      await tool.execute({
        input: { query: 'Acme', limit: 10, objectNames: ['companies'] },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(searchService.search).toHaveBeenCalledTimes(1);
      expect(searchService.search).toHaveBeenCalledWith(
        expect.objectContaining({ includedObjectNameSingulars: ['company'] }),
      );
    });

    it('should refuse a deactivated object and a message object, as the search bar skips them', async () => {
      const { tool, searchService } = buildTool();

      const output = await tool.execute({
        input: {
          query: 'Acme',
          limit: 10,
          objectNames: ['archived', 'messages'],
        },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(output.success).toBe(false);
      expect(output.error).toBe(
        'Not a searchable object you can read: archived, messages. Searchable objects: company, person.',
      );
      expect(searchService.search).not.toHaveBeenCalled();
    });

    it('should refuse an object the caller cannot read, naming the searchable ones', async () => {
      const { tool, searchService } = buildTool();

      const output = await tool.execute({
        input: { query: 'Acme', limit: 10, objectNames: ['opportunity'] },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(output.success).toBe(false);
      expect(output.error).toBe(
        'Not a searchable object you can read: opportunity. Searchable objects: company, person.',
      );
      expect(searchService.search).not.toHaveBeenCalled();
    });

    it('should keep to the explicit object grants of an agent run', async () => {
      const { tool, searchService } = buildTool();

      await tool.execute({
        input: { query: 'Acme', limit: 10 },
        context: {
          workspaceId: WORKSPACE_ID,
          authContext: AUTH_CONTEXT,
          explicitObjectGrants: {
            canReadAllObjectRecords: false,
            canUpdateAllObjectRecords: false,
            canSoftDeleteAllObjectRecords: false,
            canDestroyAllObjectRecords: false,
            objectPermissions: [
              {
                objectUniversalIdentifier: 'universal-person-id',
                canReadObjectRecords: true,
              },
            ],
          },
        },
      });

      expect(searchService.search).toHaveBeenCalledTimes(1);
      expect(searchService.search).toHaveBeenCalledWith(
        expect.objectContaining({ includedObjectNameSingulars: ['person'] }),
      );
    });

    it('should not search every object when the caller can read none', async () => {
      const { tool, searchService } = buildTool({
        readableObjectMetadataIds: [],
      });

      const output = await tool.execute({
        input: { query: 'Acme', limit: 10 },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(output).toMatchObject({
        success: true,
        result: { records: [], hasNextPage: false },
      });
      expect(searchService.search).not.toHaveBeenCalled();
    });

    it('should refuse a caller without a role', async () => {
      const { tool, searchService } = buildTool({ hasRole: false });

      const output = await tool.execute({
        input: { query: 'Acme', limit: 10 },
        context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
      });

      expect(output.success).toBe(false);
      expect(searchService.search).not.toHaveBeenCalled();
    });
  });
});
