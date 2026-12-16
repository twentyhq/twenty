import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { waitForTimelineActivities } from 'test/integration/utils/wait-for-timeline-activities.util';

const TEST_WORKSPACE_SCHEMA = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

const TOOL_NAMES = {
  createCompany: 'create_one_company',
  createNote: 'create_one_note',
  createNoteTarget: 'create_one_note_target',
  createPerson: 'create_one_person',
  findCompanies: 'find_many_companies',
  findPeople: 'find_many_people',
  mergeCompanies: 'merge_many_companies',
  groupByNoteTargets: 'group_by_note_targets',
  groupByCompanies: 'group_by_companies',
} as const;

type McpToolCallResult = {
  content?: Array<{ type: string; text: string }>;
  isError?: boolean;
};

type DatabaseToolPayload<TResult> = {
  success: boolean;
  message: string;
  result: TResult;
  error?: string;
};

type LearnToolsPayload = {
  tools: Array<{
    name: string;
    description?: string;
    inputSchema?: Record<string, unknown>;
  }>;
  notFound: string[];
  suggestions?: Record<string, string[]>;
  message: string;
};

type CreatedRecord = { id: string };

type FoundRecords = { records: CreatedRecord[] };

const baseUrl = `http://localhost:${APP_PORT}`;
const endpoint = '/mcp';

const postMcp = (body: Record<string, unknown>) =>
  request(baseUrl)
    .post(endpoint)
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(JSON.stringify(body));

const callMcpTool = async (
  name: string,
  args: Record<string, unknown>,
  id: string = `call-${randomUUID()}`,
): Promise<McpToolCallResult> => {
  const res = await postMcp({
    jsonrpc: '2.0',
    method: 'tools/call',
    id,
    params: { name, arguments: args },
  }).expect(200);

  expect(res.body.id).toBe(id);
  expect(res.body.jsonrpc).toBe('2.0');
  expect(res.body.error).toBeUndefined();

  return res.body.result as McpToolCallResult;
};

const parseToolPayload = <T>(result: McpToolCallResult): T => {
  expect(result.isError).toBe(false);
  expect(result.content?.[0]?.type).toBe('text');

  const raw = result.content?.[0]?.text;

  expect(raw).toBeDefined();

  return JSON.parse(raw as string) as T;
};

const executeWorkspaceTool = async <TResult>(
  toolName: string,
  args: Record<string, unknown>,
): Promise<TResult> => {
  const mcpResult = await callMcpTool('execute_tool', {
    toolName,
    arguments: args,
  });
  const payload = parseToolPayload<DatabaseToolPayload<TResult>>(mcpResult);

  expect(payload.success).toBe(true);
  expect(payload.result).toBeDefined();

  return payload.result;
};

const learnToolSchema = async (
  toolName: string,
): Promise<Record<string, unknown>> => {
  const mcpResult = await callMcpTool('learn_tools', {
    toolNames: [toolName],
    aspects: ['schema'],
  });
  const payload = parseToolPayload<LearnToolsPayload>(mcpResult);

  expect(payload.notFound).toEqual([]);
  expect(payload.tools).toHaveLength(1);
  expect(payload.tools[0].name).toBe(toolName);

  const inputSchema = payload.tools[0].inputSchema;

  expect(inputSchema).toBeDefined();

  return inputSchema as Record<string, unknown>;
};

describe('MCP tool execution (integration)', () => {
  describe('learn_tools with names it cannot learn', () => {
    const learnTools = async (toolNames: string[]) =>
      parseToolPayload<LearnToolsPayload>(
        await callMcpTool('learn_tools', {
          toolNames,
          aspects: ['description'],
        }),
      );

    it('should report a misspelled name under notFound with the closest match', async () => {
      const misspelledToolName = 'create_one_noteTarget';

      const payload = await learnTools([
        TOOL_NAMES.createNote,
        misspelledToolName,
      ]);

      expect(payload.tools.map((tool) => tool.name)).toEqual([
        TOOL_NAMES.createNote,
      ]);
      expect(payload.notFound).toEqual([misspelledToolName]);
      expect(payload.suggestions?.[misspelledToolName]).toContain(
        TOOL_NAMES.createNoteTarget,
      );
    });

    it('should report an excluded tool under notFound and never suggest it', async () => {
      const excludedToolName = 'http_request';
      const misspelledExcludedToolName = 'http_requests';

      const payload = await learnTools([
        excludedToolName,
        misspelledExcludedToolName,
      ]);

      expect(payload.tools).toEqual([]);
      expect(payload.notFound).toEqual([
        excludedToolName,
        misspelledExcludedToolName,
      ]);
      expect(Object.values(payload.suggestions ?? {}).flat()).not.toContain(
        excludedToolName,
      );
    });
  });

  describe('create_note_target (morph relation join)', () => {
    let createdCompanyId: string | undefined;
    let createdNoteId: string | undefined;
    let createdNoteTargetId: string | undefined;

    afterAll(async () => {
      if (createdNoteTargetId) {
        await deleteRecordsByIds('noteTarget', [createdNoteTargetId]);
      }
      if (createdNoteId) {
        await deleteRecordsByIds('note', [createdNoteId]);
      }
      if (createdCompanyId) {
        await deleteRecordsByIds('company', [createdCompanyId]);
      }
    });

    it('should expose the morph-relation join columns as `${name}Id` UUID parameters', async () => {
      const inputSchema = await learnToolSchema(TOOL_NAMES.createNoteTarget);

      const schema = inputSchema as {
        properties?: Record<
          string,
          { type?: string; format?: string; $ref?: string }
        >;
        $defs?: Record<string, { type?: string; format?: string }>;
      };

      const properties = schema.properties;

      expect(properties).toBeDefined();

      const resolveProperty = (
        prop: { type?: string; format?: string; $ref?: string } | undefined,
      ) => {
        if (!prop) {
          return undefined;
        }
        if (prop.$ref && schema.$defs) {
          const defKey = prop.$ref.replace('#/$defs/', '');

          return schema.$defs[defKey];
        }

        return prop;
      };

      expect(resolveProperty(properties?.noteId)).toMatchObject({
        type: 'string',
        format: 'uuid',
      });

      // Morph relations must be exposed as `${name}Id` UUIDs: the data-arg-processor only accepts that form for writes
      expect(resolveProperty(properties?.targetCompanyId)).toMatchObject({
        type: 'string',
        format: 'uuid',
      });
      expect(resolveProperty(properties?.targetPersonId)).toMatchObject({
        type: 'string',
        format: 'uuid',
      });
      expect(resolveProperty(properties?.targetOpportunityId)).toMatchObject({
        type: 'string',
        format: 'uuid',
      });

      expect(properties?.targetCompany).toBeUndefined();
      expect(properties?.targetPerson).toBeUndefined();
      expect(properties?.targetOpportunity).toBeUndefined();
    });

    it('should persist targetCompanyId when create_note_target is invoked via MCP', async () => {
      const company = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createCompany,
        { name: `mcp-tool-exec-company-${randomUUID()}` },
      );

      createdCompanyId = company.id;
      expect(createdCompanyId).toBeDefined();

      const note = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createNote,
        { title: `mcp-tool-exec-note-${randomUUID()}` },
      );

      createdNoteId = note.id;
      expect(createdNoteId).toBeDefined();

      const noteTarget = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createNoteTarget,
        {
          noteId: createdNoteId,
          targetCompanyId: createdCompanyId,
        },
      );

      createdNoteTargetId = noteTarget.id;
      expect(createdNoteTargetId).toBeDefined();

      const rows = (await global.testDataSource.query(
        `SELECT "noteId", "targetCompanyId", "targetPersonId", "targetOpportunityId"
         FROM "${TEST_WORKSPACE_SCHEMA}"."noteTarget" WHERE id = $1`,
        [createdNoteTargetId],
      )) as Array<{
        noteId: string;
        targetCompanyId: string | null;
        targetPersonId: string | null;
        targetOpportunityId: string | null;
      }>;

      expect(rows).toHaveLength(1);
      expect(rows[0].noteId).toBe(createdNoteId);
      expect(rows[0].targetCompanyId).toBe(createdCompanyId);
      expect(rows[0].targetPersonId).toBeNull();
      expect(rows[0].targetOpportunityId).toBeNull();
    });
  });

  describe('group_by_note_targets (morph relation column)', () => {
    let createdCompanyAId: string | undefined;
    let createdCompanyBId: string | undefined;
    const createdNoteIds: string[] = [];
    const createdNoteTargetIds: string[] = [];

    beforeAll(async () => {
      const companyA = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createCompany,
        { name: `mcp-group-by-company-A-${randomUUID()}` },
      );

      createdCompanyAId = companyA.id;

      const companyB = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createCompany,
        { name: `mcp-group-by-company-B-${randomUUID()}` },
      );

      createdCompanyBId = companyB.id;

      const targetCompanyIds = [
        createdCompanyAId,
        createdCompanyAId,
        createdCompanyBId,
      ];

      for (const targetCompanyId of targetCompanyIds) {
        const note = await executeWorkspaceTool<CreatedRecord>(
          TOOL_NAMES.createNote,
          { title: `mcp-group-by-note-${randomUUID()}` },
        );

        createdNoteIds.push(note.id);

        const noteTarget = await executeWorkspaceTool<CreatedRecord>(
          TOOL_NAMES.createNoteTarget,
          { noteId: note.id, targetCompanyId },
        );

        createdNoteTargetIds.push(noteTarget.id);
      }
    });

    afterAll(async () => {
      if (createdNoteTargetIds.length > 0) {
        await deleteRecordsByIds('noteTarget', createdNoteTargetIds);
      }
      if (createdNoteIds.length > 0) {
        await deleteRecordsByIds('note', createdNoteIds);
      }

      const companyIds = [createdCompanyAId, createdCompanyBId].filter(
        (id): id is string => typeof id === 'string',
      );

      if (companyIds.length > 0) {
        await deleteRecordsByIds('company', companyIds);
      }
    });

    it('should expose targetCompanyId as a valid groupBy option', async () => {
      const inputSchema = await learnToolSchema(TOOL_NAMES.groupByNoteTargets);
      const groupByItems = (
        inputSchema as {
          properties?: {
            groupBy?: {
              items?: {
                anyOf?: Array<{ properties?: Record<string, unknown> }>;
                properties?: Record<string, unknown>;
              };
            };
          };
        }
      ).properties?.groupBy?.items;

      expect(groupByItems).toBeDefined();

      const groupByColumns = new Set<string>();

      if (groupByItems?.anyOf) {
        for (const variant of groupByItems.anyOf) {
          for (const propertyName of Object.keys(variant.properties ?? {})) {
            groupByColumns.add(propertyName);
          }
        }
      } else if (groupByItems?.properties) {
        for (const propertyName of Object.keys(groupByItems.properties)) {
          groupByColumns.add(propertyName);
        }
      }

      expect(groupByColumns.has('noteId')).toBe(true);
      expect(groupByColumns.has('targetCompanyId')).toBe(true);
      expect(groupByColumns.has('targetPersonId')).toBe(true);
      expect(groupByColumns.has('targetOpportunityId')).toBe(true);
    });

    it('should group noteTargets by targetCompanyId via MCP', async () => {
      type GroupByGroup = {
        dimensions: unknown[];
        value: string | number;
      };
      type GroupByResult = {
        groups: GroupByGroup[];
        dimensionLabels: string[];
        aggregation: string;
        groupCount: number;
      };

      const result = await executeWorkspaceTool<GroupByResult>(
        TOOL_NAMES.groupByNoteTargets,
        {
          groupBy: [{ targetCompanyId: true }],
          aggregateOperation: 'COUNT',
          filter: { noteId: { in: createdNoteIds } },
        },
      );

      expect(result.dimensionLabels).toEqual(['targetCompanyId']);
      expect(result.aggregation).toBe('COUNT');
      expect(result.groupCount).toBe(2);

      // Dimensions are returned positionally, aligned with dimensionLabels.
      const countsByCompany = Object.fromEntries(
        result.groups.map((group) => [
          String(group.dimensions[0]),
          Number(group.value),
        ]),
      );

      expect(countsByCompany[createdCompanyAId as string]).toBe(2);
      expect(countsByCompany[createdCompanyBId as string]).toBe(1);
    });
  });

  describe('group_by_companies (multi-select work policy)', () => {
    const createdCompanyIds: string[] = [];
    const createdCompanyNames: string[] = [];

    type GroupByResult = {
      groups: Array<{ dimensions: unknown[]; value: string | number }>;
      dimensionLabels: string[];
      aggregation: string;
      groupCount: number;
    };

    beforeAll(async () => {
      const workPolicies = [
        ['ON_SITE', 'HYBRID'],
        ['HYBRID'],
        ['REMOTE_WORK'],
        [],
      ];

      for (const workPolicy of workPolicies) {
        const name = `mcp-group-by-work-policy-${randomUUID()}`;
        const company = await executeWorkspaceTool<CreatedRecord>(
          TOOL_NAMES.createCompany,
          { name, workPolicy },
        );

        createdCompanyIds.push(company.id);
        createdCompanyNames.push(name);
      }
    });

    afterAll(async () => {
      if (createdCompanyIds.length > 0) {
        await deleteRecordsByIds('company', createdCompanyIds);
      }
    });

    it('counts each selected value and preserves the empty-array null group', async () => {
      const result = await executeWorkspaceTool<GroupByResult>(
        TOOL_NAMES.groupByCompanies,
        {
          groupBy: [{ workPolicy: { unnest: true } }],
          aggregateOperation: 'COUNT',
          filter: { name: { in: createdCompanyNames } },
        },
      );

      expect(result.dimensionLabels).toEqual(['workPolicy']);
      expect(result.aggregation).toBe('COUNT');
      expect(result.groupCount).toBe(4);
      expect(result.groups).toHaveLength(4);

      const countsByWorkPolicy = Object.fromEntries(
        result.groups.map((group) => [
          String(group.dimensions[0]),
          Number(group.value),
        ]),
      );

      expect(countsByWorkPolicy).toEqual({
        HYBRID: 2,
        ON_SITE: 1,
        REMOTE_WORK: 1,
        null: 1,
      });
    });

    it('keeps whole-array grouping as the default', async () => {
      const result = await executeWorkspaceTool<GroupByResult>(
        TOOL_NAMES.groupByCompanies,
        {
          groupBy: [{ workPolicy: true }],
          aggregateOperation: 'COUNT',
          filter: { name: { in: createdCompanyNames } },
        },
      );

      expect(result.dimensionLabels).toEqual(['workPolicy']);
      expect(result.aggregation).toBe('COUNT');
      expect(result.groupCount).toBe(4);
      expect(result.groups).toHaveLength(4);
      expect(result.groups.map((group) => Number(group.value))).toEqual([
        1, 1, 1, 1,
      ]);
    });
  });

  describe('merge_many_companies', () => {
    const keptCompanyName = `mcp-merge-kept-${randomUUID()}`;
    let keptCompanyId: string;
    let duplicateCompanyId: string;
    let relatedPersonId: string;

    type MergedCompany = { id: string; name: string; employees: number };

    beforeAll(async () => {
      const keptCompany = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createCompany,
        { name: keptCompanyName },
      );

      keptCompanyId = keptCompany.id;

      const duplicateCompany = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createCompany,
        { name: `mcp-merge-duplicate-${randomUUID()}`, employees: 42 },
      );

      duplicateCompanyId = duplicateCompany.id;

      const relatedPerson = await executeWorkspaceTool<CreatedRecord>(
        TOOL_NAMES.createPerson,
        {
          name: { firstName: 'Merge', lastName: 'Contact' },
          companyId: duplicateCompanyId,
        },
      );

      relatedPersonId = relatedPerson.id;

      await waitForTimelineActivities('targetCompanyId', [
        keptCompanyId,
        duplicateCompanyId,
      ]);
      await waitForTimelineActivities('targetPersonId', [relatedPersonId]);
    });

    afterAll(async () => {
      await deleteRecordsByIds('person', [relatedPersonId]);
      await deleteRecordsByIds('company', [keptCompanyId, duplicateCompanyId]);
    });

    const findCompanyIds = async (): Promise<string[]> => {
      const rows = (await global.testDataSource.query(
        `SELECT id FROM "${TEST_WORKSPACE_SCHEMA}"."company" WHERE id = ANY($1)`,
        [[keptCompanyId, duplicateCompanyId]],
      )) as Array<{ id: string }>;

      return rows.map(({ id }) => id);
    };

    const findRelatedPersonCompanyId = async (): Promise<string> => {
      const [person] = (await global.testDataSource.query(
        `SELECT "companyId" FROM "${TEST_WORKSPACE_SCHEMA}"."person" WHERE id = $1`,
        [relatedPersonId],
      )) as Array<{ companyId: string }>;

      return person.companyId;
    };

    it('should preview the merged company with dryRun without changing any data', async () => {
      const preview = await executeWorkspaceTool<MergedCompany>(
        TOOL_NAMES.mergeCompanies,
        {
          ids: [keptCompanyId, duplicateCompanyId],
          conflictPriorityIndex: 0,
          dryRun: true,
        },
      );

      expect(preview).toMatchObject({
        id: keptCompanyId,
        name: keptCompanyName,
        employees: 42,
      });
      expect(await findCompanyIds()).toHaveLength(2);
      expect(await findRelatedPersonCompanyId()).toBe(duplicateCompanyId);
    });

    it('should move the related person to the kept company and delete the duplicate', async () => {
      const mergedCompany = await executeWorkspaceTool<MergedCompany>(
        TOOL_NAMES.mergeCompanies,
        { ids: [keptCompanyId, duplicateCompanyId], conflictPriorityIndex: 0 },
      );

      expect(mergedCompany).toMatchObject({
        id: keptCompanyId,
        name: keptCompanyName,
        employees: 42,
      });
      expect(await findCompanyIds()).toEqual([keptCompanyId]);
      expect(await findRelatedPersonCompanyId()).toBe(keptCompanyId);
    });
  });

  describe('relation filters', () => {
    const companyName = `mcp-relation-filter-${randomUUID()}`;
    let companyId: string;
    let linkedPersonId: string;
    let unlinkedPersonId: string;

    beforeAll(async () => {
      companyId = (
        await executeWorkspaceTool<CreatedRecord>(TOOL_NAMES.createCompany, {
          name: companyName,
        })
      ).id;

      linkedPersonId = (
        await executeWorkspaceTool<CreatedRecord>(TOOL_NAMES.createPerson, {
          name: { firstName: 'Relation', lastName: 'Linked' },
          companyId,
        })
      ).id;

      unlinkedPersonId = (
        await executeWorkspaceTool<CreatedRecord>(TOOL_NAMES.createPerson, {
          name: { firstName: 'Relation', lastName: 'Unlinked' },
        })
      ).id;
    });

    afterAll(async () => {
      await deleteRecordsByIds('person', [linkedPersonId, unlinkedPersonId]);
      await deleteRecordsByIds('company', [companyId]);
    });

    const toIds = ({ records }: FoundRecords) => records.map(({ id }) => id);

    const COMPANY_RELATION_FILTER = {
      type: 'object',
      description: expect.stringContaining('find_many_companies'),
    };

    it('should advertise a filter on the related company in the find_many_people schema', async () => {
      expect(await learnToolSchema(TOOL_NAMES.findPeople)).toMatchObject({
        $defs: {
          RecordFilter: { properties: { company: COMPANY_RELATION_FILTER } },
        },
      });
    });

    it('should advertise relation filters on system objects but not on bulk mutation tools', async () => {
      expect(await learnToolSchema('find_many_note_targets')).toMatchObject({
        $defs: {
          RecordFilter: {
            properties: { targetCompany: COMPANY_RELATION_FILTER },
          },
        },
      });

      const deleteManySchema = await learnToolSchema('delete_many_people');

      expect(JSON.stringify(deleteManySchema)).not.toContain(
        'find_many_companies',
      );
    });

    it('should filter people by a field of their company with find_many_people', async () => {
      const result = await executeWorkspaceTool<FoundRecords>(
        TOOL_NAMES.findPeople,
        {
          select: ['id'],
          filter: { company: { name: { ilike: `%${companyName}%` } } },
        },
      );

      expect(toIds(result)).toEqual([linkedPersonId]);
    });

    it('should refuse a field condition passed beside filter instead of inside it', async () => {
      const result = await callMcpTool('execute_tool', {
        toolName: TOOL_NAMES.findPeople,
        arguments: {
          select: ['id'],
          company: { name: { ilike: `%${companyName}%` } },
        },
      });

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content?.[0]?.text ?? '{}')).toMatchObject({
        success: false,
        error: expect.stringContaining('unknown argument(s) company'),
      });
    });

    it('should filter people by a field of their company with find_records', async () => {
      const payload = parseToolPayload<DatabaseToolPayload<FoundRecords>>(
        await callMcpTool('find_records', {
          objectName: 'person',
          select: ['id'],
          filter: { company: { name: { ilike: `%${companyName}%` } } },
        }),
      );

      expect(payload.success).toBe(true);
      expect(toIds(payload.result)).toEqual([linkedPersonId]);
    });

    it('should match companies when any of their people matches', async () => {
      const findCompanyIdsByPersonLastName = async (lastName: string) =>
        toIds(
          await executeWorkspaceTool<FoundRecords>(TOOL_NAMES.findCompanies, {
            select: ['id'],
            filter: {
              name: { eq: companyName },
              people: { name: { lastName: { eq: lastName } } },
            },
          }),
        );

      expect(await findCompanyIdsByPersonLastName('Linked')).toEqual([
        companyId,
      ]);
      expect(await findCompanyIdsByPersonLastName('Unlinked')).toEqual([]);
    });
  });

  describe('action tools', () => {
    it('should refuse an unknown argument instead of dropping it', async () => {
      const result = await callMcpTool('search_help_center', {
        query: 'workflows',
        maxResults: 3,
      });

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content?.[0]?.text ?? '{}')).toMatchObject({
        success: false,
        error: expect.stringContaining('unknown argument(s) maxResults'),
      });
    });
  });

  describe('restore_records and destroy_records', () => {
    const namePrefix = `mcp-restore-${randomUUID()}`;
    let deletedCompanyId: string;
    let activeCompanyId: string;

    type CompanyRow = { id: string; deletedAt: string | null; updatedAt: Date };

    const findCompanyRows = async (): Promise<CompanyRow[]> =>
      (await global.testDataSource.query(
        `SELECT id, "deletedAt", "updatedAt" FROM "${TEST_WORKSPACE_SCHEMA}"."company" WHERE id = ANY($1) ORDER BY name`,
        [[deletedCompanyId, activeCompanyId]],
      )) as CompanyRow[];

    beforeAll(async () => {
      deletedCompanyId = (
        await executeWorkspaceTool<CreatedRecord>(TOOL_NAMES.createCompany, {
          name: `${namePrefix}-a-deleted`,
        })
      ).id;
      activeCompanyId = (
        await executeWorkspaceTool<CreatedRecord>(TOOL_NAMES.createCompany, {
          name: `${namePrefix}-b-active`,
        })
      ).id;

      const deletePayload = parseToolPayload<DatabaseToolPayload<unknown>>(
        await callMcpTool('delete_records', {
          objectName: 'company',
          filter: { id: { in: [deletedCompanyId] } },
        }),
      );

      expect(deletePayload.success).toBe(true);
    });

    afterAll(async () => {
      await deleteRecordsByIds('company', [deletedCompanyId, activeCompanyId]);
    });

    it('should restore only the deleted records matching the filter', async () => {
      const [, activeBefore] = await findCompanyRows();

      const payload = parseToolPayload<DatabaseToolPayload<CreatedRecord[]>>(
        await callMcpTool('restore_records', {
          objectName: 'company',
          filter: { name: { like: `${namePrefix}%` } },
        }),
      );

      expect(payload.success).toBe(true);
      expect(payload.result).toEqual([{ id: deletedCompanyId }]);

      const [deletedAfter, activeAfter] = await findCompanyRows();

      expect(deletedAfter.deletedAt).toBeNull();
      expect(activeAfter.updatedAt).toEqual(activeBefore.updatedAt);
    });

    it('should permanently remove the records matching the filter', async () => {
      const payload = parseToolPayload<DatabaseToolPayload<unknown>>(
        await callMcpTool('destroy_records', {
          objectName: 'company',
          filter: { id: { in: [deletedCompanyId, activeCompanyId] } },
        }),
      );

      expect(payload.success).toBe(true);
      expect(await findCompanyRows()).toEqual([]);
    });
  });
});
