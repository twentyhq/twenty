import { Test } from '@nestjs/testing';

import { Kind, parse } from 'graphql';
import { FieldMetadataType } from 'twenty-shared/types';

import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { type RecordQueryTimer } from 'src/engine/api/common/common-query-runners/metrics/create-record-query-timer.util';
import { ViewRecordQueryService } from 'src/engine/api/common/common-query-runners/view/services/view-record-query.service';
import {
  buildCommonSelectedFields,
  isConnectionPageSelected,
} from 'src/engine/api/graphql/direct-execution/utils/build-common-selected-fields.util';
import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import {
  applyRowAccessCondition,
  buildQueryBuilder,
} from 'src/engine/twenty-orm/query-builder/__tests__/workspace-select-query-builder-test-shapes.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

jest.mock(
  'src/engine/api/common/common-query-runners/common-base-query-runner.service',
  () => ({
    CommonBaseQueryRunnerService: class {
      getReadRepository<ReadRepository>({
        repository,
      }: {
        repository: ReadRepository;
      }) {
        return repository;
      }
    },
  }),
);

jest.mock(
  'src/engine/api/common/common-query-runners/view/services/view-record-query.service',
  () => ({
    ViewRecordQueryService: class {},
  }),
);

const idField = getFlatFieldMetadataMock({
  id: 'field-id',
  universalIdentifier: 'field-id',
  objectMetadataId: 'person-object-id',
  name: 'id',
  type: FieldMetadataType.UUID,
});

const workspaceSchemaBuilderContext = {
  flatObjectMetadata: getFlatObjectMetadataMock({
    id: idField.objectMetadataId,
    universalIdentifier: idField.objectMetadataId,
    nameSingular: 'person',
    fieldIds: [idField.id],
  }),
  flatFieldMetadataMaps: {
    byUniversalIdentifier: { [idField.universalIdentifier]: idField },
    universalIdentifierById: { [idField.id]: idField.universalIdentifier },
    universalIdentifiersByApplicationId: {},
  },
  flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
};

let runner: CommonFindManyQueryRunnerService;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    providers: [
      CommonFindManyQueryRunnerService,
      { provide: ViewRecordQueryService, useValue: {} },
    ],
  }).compile();

  runner = module.get(CommonFindManyQueryRunnerService);
});

const runFindMany = async ({
  selection,
  aggregates = {},
}: {
  selection: string;
  aggregates?: Record<string, number>;
}) => {
  const [operation] = parse(`{ people { ${selection} } }`).definitions;

  if (
    operation.kind !== Kind.OPERATION_DEFINITION ||
    operation.selectionSet.selections[0].kind !== Kind.FIELD
  ) {
    throw new Error('Expected a query field');
  }

  const fieldSelections = getGraphqlFieldSelections({
    fieldNodes: [operation.selectionSet.selections[0]],
    fragments: {},
    variableValues: {},
  });
  const { queryBuilder, executedStatements } = buildQueryBuilder({
    rows: [{ person_id: 'first', ...aggregates }, { person_id: 'second' }],
    onBeforeExecute: applyRowAccessCondition,
  });
  const phases: string[] = [];
  const measureQueryPhase: RecordQueryTimer = async ({ phase, run }) => {
    phases.push(phase);
    return run();
  };
  const selectedFields = buildCommonSelectedFields({
    ...workspaceSchemaBuilderContext,
    selectionKind: 'connection',
    fieldSelections,
  });
  const commonQueryParser = new CommonQueryParser(
    workspaceSchemaBuilderContext,
  );

  const { result } = await runner.run(
    {
      first: 1,
      shouldIncludePage: isConnectionPageSelected(fieldSelections),
      selectedFieldsResult:
        commonQueryParser.parseSelectedFields(selectedFields),
    },
    {
      ...workspaceSchemaBuilderContext,
      authContext: buildSystemAuthContext('workspace'),
      objectIdByNameSingular: { person: idField.objectMetadataId },
      flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
      permissionsPrincipals: undefined,
      commonQueryParser,
      measureQueryPhase,
      repository: { createQueryBuilder: () => queryBuilder },
    },
  );

  return { result, phases, executedStatements };
};

describe('findMany connection selections', () => {
  it.each([
    {
      selection: 'totalCount',
      phase: 'total_count',
      aggregates: { totalCount: 2 },
    },
    {
      selection: 'totalCount edges @skip(if: true) { cursor }',
      phase: 'total_count',
      aggregates: { totalCount: 2 },
    },
    {
      selection: '__typename unique: countUniqueValuesId',
      phase: 'aggregates',
      aggregates: { countUniqueValuesId: 2 },
    },
    {
      selection: 'totalCount countUniqueValuesId',
      phase: 'total_count_with_aggregates',
      aggregates: { totalCount: 2, countUniqueValuesId: 2 },
    },
  ] as const)(
    'executes only the aggregate query for $selection',
    async ({ selection, phase, aggregates }) => {
      const { result, phases, executedStatements } = await runFindMany({
        selection,
        aggregates,
      });

      expect(phases).toEqual([phase]);
      expect(executedStatements).toHaveLength(1);
      expect(executedStatements[0].text).toContain(
        '"person"."deletedAt" IS NULL',
      );
      expect(executedStatements[0].values).toContain('company-1');
      for (const name of Object.keys(aggregates)) {
        expect(executedStatements[0].text).toContain(`AS "${name}"`);
      }
      expect(result).toMatchObject({
        records: [],
        aggregatedValues: aggregates,
      });
    },
  );

  it('only fetches the page when pageInfo is requested on its own', async () => {
    const { result, phases, executedStatements } = await runFindMany({
      selection: 'pageInfo { hasNextPage endCursor }',
    });

    expect(phases).toEqual(['page']);
    expect(executedStatements).toHaveLength(1);
    expect(result.pageInfo.hasNextPage).toBe(true);
    expect(result.pageInfo.endCursor).toEqual(expect.any(String));
  });

  it.each([
    'edges { node { id } }',
    'items: edges { cursor }',
    '... on PersonConnection { paging: pageInfo { hasNextPage } }',
  ])('keeps the page with totalCount and %s', async (selection) => {
    const { result, phases, executedStatements } = await runFindMany({
      selection: `totalCount ${selection}`,
      aggregates: { totalCount: 2 },
    });

    expect(phases).toEqual(['page', 'total_count']);
    expect(executedStatements).toHaveLength(2);
    expect(result).toMatchObject({
      records: [{ id: 'first' }],
      pageInfo: { hasNextPage: true },
      totalCount: 2,
    });
  });
});
