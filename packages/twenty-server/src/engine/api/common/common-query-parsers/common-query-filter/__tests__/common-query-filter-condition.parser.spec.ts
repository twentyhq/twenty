import {
  createWhereExpressionRecorder,
  type RecordedWhereCall,
} from 'test/utils/create-where-expression-recorder.util';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { type WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { CommonQueryFilterConditionParser } from 'src/engine/api/common/common-query-parsers/common-query-filter/common-query-filter-condition.parser';
import { type ParentFilterScope } from 'src/engine/api/common/common-query-parsers/common-query-filter/common-query-filter-field.parser';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import { NO_RECORD_READ_RESTRICTIONS } from 'src/engine/permissions/constants/no-record-read-restrictions.constant';
import { buildQueryBuilder } from 'src/engine/twenty-orm/query-builder/__tests__/workspace-select-query-builder-test-shapes.util';

const createFlatFieldMetadata = (
  overrides: Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  ({
    id: 'field-id',
    name: 'field',
    type: FieldMetadataType.TEXT,
    universalIdentifier: 'field-universal-id',
    ...overrides,
  }) as FlatFieldMetadata;

const nameField = createFlatFieldMetadata({
  id: 'name-field-id',
  name: 'name',
  type: FieldMetadataType.TEXT,
  universalIdentifier: 'name-field-universal-id',
});

const employeesField = createFlatFieldMetadata({
  id: 'employees-field-id',
  name: 'employees',
  type: FieldMetadataType.NUMBER,
  universalIdentifier: 'employees-field-universal-id',
});

const createdAtField = createFlatFieldMetadata({
  id: 'created-at-field-id',
  name: 'createdAt',
  type: FieldMetadataType.DATE_TIME,
  universalIdentifier: 'created-at-field-universal-id',
});

const lastContactAtField = createFlatFieldMetadata({
  id: 'last-contact-at-field-id',
  name: 'lastContactAt',
  type: FieldMetadataType.DATE_TIME,
  universalIdentifier: 'last-contact-at-field-universal-id',
});

const companyPeopleField = createFlatFieldMetadata({
  id: 'company-people-field-id',
  name: 'people',
  type: FieldMetadataType.RELATION,
  relationTargetFieldMetadataId: 'person-company-field-id',
  settings: { relationType: RelationType.ONE_TO_MANY },
  universalIdentifier: 'company-people-field-universal-id',
});

const companyAccountOwnerField = createFlatFieldMetadata({
  id: 'company-account-owner-field-id',
  name: 'accountOwner',
  type: FieldMetadataType.RELATION,
  relationTargetFieldMetadataId: 'workspace-member-companies-field-id',
  settings: { relationType: RelationType.MANY_TO_ONE },
  universalIdentifier: 'company-account-owner-field-universal-id',
});

const companyFields = [
  nameField,
  employeesField,
  createdAtField,
  lastContactAtField,
  companyPeopleField,
  companyAccountOwnerField,
];

const personUpdatedAtField = createFlatFieldMetadata({
  id: 'person-updated-at-field-id',
  name: 'updatedAt',
  type: FieldMetadataType.DATE_TIME,
  universalIdentifier: 'person-updated-at-field-universal-id',
});

const personCompanyField = createFlatFieldMetadata({
  id: 'person-company-field-id',
  name: 'company',
  type: FieldMetadataType.RELATION,
  relationTargetObjectMetadataId: 'company-object-id',
  relationTargetFieldMetadataId: companyPeopleField.id,
  settings: { relationType: RelationType.MANY_TO_ONE },
  universalIdentifier: 'person-company-field-universal-id',
});

const personFields = [personUpdatedAtField, personCompanyField];

const companyObjectMetadata = {
  id: 'company-object-id',
  nameSingular: 'company',
  namePlural: 'companies',
  fieldIds: companyFields.map((field) => field.id),
  universalIdentifier: 'company-object-universal-id',
} as FlatObjectMetadata;

const personObjectMetadata = {
  id: 'person-object-id',
  nameSingular: 'person',
  namePlural: 'people',
  fieldIds: personFields.map((field) => field.id),
  universalIdentifier: 'person-object-universal-id',
} as FlatObjectMetadata;

const allFields = [...companyFields, ...personFields];

const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> = {
  byUniversalIdentifier: Object.fromEntries(
    allFields.map((field) => [field.universalIdentifier, field]),
  ),
  universalIdentifierById: Object.fromEntries(
    allFields.map((field) => [field.id, field.universalIdentifier]),
  ),
  universalIdentifiersByApplicationId: {},
};

const { queryBuilder: outerQueryBuilder } = buildQueryBuilder();

const recordFilterEntries = (
  filter: Record<string, unknown>,
  parentFilterScope?: ParentFilterScope,
  queryBuilder: WorkspaceSelectQueryBuilder = outerQueryBuilder,
) => {
  const recorder = createWhereExpressionRecorder();
  const parser = new CommonQueryFilterConditionParser({
    flatObjectMetadata: companyObjectMetadata,
    flatFieldMetadataMaps,
    depth: isDefined(parentFilterScope) ? 1 : 0,
    parentFilterScope,
  });

  parser.applyFilterEntriesToWhereBrackets({
    innerQueryBuilder: recorder.whereExpression,
    outerQueryBuilder: queryBuilder,
    objectNameSingular: 'company',
    filter,
  });

  return recorder.calls;
};

const withNormalizedParameterKeys = (calls: RecordedWhereCall[]): unknown[] =>
  calls.map(({ method, node }) =>
    node.kind === 'sql'
      ? {
          method,
          sql: node.sql.replace(/(?<!:):[A-Za-z0-9_]+/g, ':parameter'),
          parameterValues: Object.values(node.parameters ?? {}),
        }
      : {
          method,
          kind: node.kind,
          children: withNormalizedParameterKeys(node.children),
        },
  );

describe('CommonQueryFilterConditionParser', () => {
  it('observes explicit filter operands across a relation and its parent reference', () => {
    const parser = new CommonQueryParser({
      flatObjectMetadata: personObjectMetadata,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps: {
        byUniversalIdentifier: {
          [companyObjectMetadata.universalIdentifier]: companyObjectMetadata,
        },
        universalIdentifierById: {
          [companyObjectMetadata.id]: companyObjectMetadata.universalIdentifier,
        },
        universalIdentifiersByApplicationId: {},
      },
    });
    const { queryBuilder } = buildQueryBuilder();
    const onFilterField = jest.fn();

    parser.applyFilterToBuilder({
      queryBuilder,
      objectNameSingular: 'person',
      recordFilter: {
        not: { company: { lastContactAt: { lteField: 'people.updatedAt' } } },
      },
      onFilterField,
    });
    parser.applyCursorFilterToBuilder({
      queryBuilder,
      objectNameSingular: 'person',
      cursorFilter: { updatedAt: { gt: '2026-01-01' } },
    });

    expect(onFilterField.mock.calls).toEqual([
      [lastContactAtField],
      [personUpdatedAtField],
    ]);
  });

  describe('applyFilterEntriesToWhereBrackets', () => {
    it('emits the first entry with where and later entries with andWhere', () => {
      const calls = recordFilterEntries({
        name: { ilike: '%acme%' },
        employees: { gte: 5 },
      });

      expect(calls).toHaveLength(2);
      expect(calls[0].method).toBe('where');
      expect(calls[1].method).toBe('andWhere');
      expect(calls[0].node.kind).toBe('sql');
      expect(calls[1].node.kind).toBe('sql');
    });

    it('passes the leaf condition and its parameters through to the query builder', () => {
      const calls = recordFilterEntries({ name: { ilike: '%acme%' } });

      expect(calls).toHaveLength(1);

      const node = calls[0].node;

      if (node.kind !== 'sql') {
        throw new Error('Expected a sql node');
      }

      expect(node.sql).toContain('"company"."name"');
      expect(Object.values(node.parameters ?? {})).toEqual(['%acme%']);
    });

    it('wraps an and group in brackets and joins its elements with andWhere', () => {
      const calls = recordFilterEntries({
        and: [{ name: { ilike: '%a%' } }, { employees: { gte: 1 } }],
      });

      expect(calls).toEqual([
        {
          method: 'where',
          node: {
            kind: 'brackets',
            children: [
              {
                method: 'where',
                node: {
                  kind: 'brackets',
                  children: [
                    {
                      method: 'where',
                      node: expect.objectContaining({ kind: 'sql' }),
                    },
                  ],
                },
              },
              {
                method: 'andWhere',
                node: {
                  kind: 'brackets',
                  children: [
                    {
                      method: 'where',
                      node: expect.objectContaining({ kind: 'sql' }),
                    },
                  ],
                },
              },
            ],
          },
        },
      ]);
    });

    it('wraps an or group in brackets and joins its elements with orWhere', () => {
      const calls = recordFilterEntries({
        or: [{ name: { ilike: '%a%' } }, { employees: { gte: 1 } }],
      });

      expect(calls).toEqual([
        {
          method: 'where',
          node: {
            kind: 'brackets',
            children: [
              {
                method: 'where',
                node: expect.objectContaining({ kind: 'brackets' }),
              },
              {
                method: 'orWhere',
                node: expect.objectContaining({ kind: 'brackets' }),
              },
            ],
          },
        },
      ]);
    });

    it('applies an or group that is not wrapped in an array', () => {
      const calls = recordFilterEntries({ or: { name: { ilike: '%acme%' } } });

      expect(withNormalizedParameterKeys(calls)).toEqual(
        withNormalizedParameterKeys(
          recordFilterEntries({ or: [{ name: { ilike: '%acme%' } }] }),
        ),
      );
      expect(calls).toEqual([
        {
          method: 'where',
          node: {
            kind: 'brackets',
            children: [
              {
                method: 'where',
                node: {
                  kind: 'brackets',
                  children: [
                    {
                      method: 'where',
                      node: expect.objectContaining({ kind: 'sql' }),
                    },
                  ],
                },
              },
            ],
          },
        },
      ]);
    });

    it('emits a not group as notBrackets', () => {
      const calls = recordFilterEntries({ not: { name: { ilike: '%a%' } } });

      expect(calls).toEqual([
        {
          method: 'where',
          node: {
            kind: 'notBrackets',
            children: [
              {
                method: 'where',
                node: expect.objectContaining({ kind: 'sql' }),
              },
            ],
          },
        },
      ]);
    });

    it('attaches a logical group with andWhere when it is not the first entry', () => {
      const calls = recordFilterEntries({
        name: { ilike: '%a%' },
        and: [{ employees: { gte: 1 } }],
      });

      expect(calls).toHaveLength(2);
      expect(calls[0]).toEqual({
        method: 'where',
        node: expect.objectContaining({ kind: 'sql' }),
      });
      expect(calls[1]).toEqual({
        method: 'andWhere',
        node: expect.objectContaining({ kind: 'brackets' }),
      });
    });

    it('recurses through nested logical groups', () => {
      const calls = recordFilterEntries({
        and: [{ or: [{ not: { name: { ilike: '%a%' } } }] }],
      });

      expect(calls).toEqual([
        {
          method: 'where',
          node: {
            kind: 'brackets',
            children: [
              {
                method: 'where',
                node: {
                  kind: 'brackets',
                  children: [
                    {
                      method: 'where',
                      node: {
                        kind: 'brackets',
                        children: [
                          {
                            method: 'where',
                            node: {
                              kind: 'brackets',
                              children: [
                                {
                                  method: 'where',
                                  node: {
                                    kind: 'notBrackets',
                                    children: [
                                      {
                                        method: 'where',
                                        node: expect.objectContaining({
                                          kind: 'sql',
                                        }),
                                      },
                                    ],
                                  },
                                },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ]);
    });

    it('emits nothing for an empty filter', () => {
      expect(recordFilterEntries({})).toEqual([]);
    });
  });

  describe('field references', () => {
    const getSql = (calls: RecordedWhereCall[]) => {
      const node = calls[0]?.node;

      if (node?.kind !== 'sql') {
        throw new Error('Expected a sql node');
      }

      return node;
    };

    it('compares two columns of the same record without parameters', () => {
      const node = getSql(
        recordFilterEntries({ lastContactAt: { gtField: 'createdAt' } }),
      );

      expect(node.sql).toBe(
        '"company"."lastContactAt" > "company"."createdAt"',
      );
      expect(node.parameters ?? {}).toEqual({});
    });

    const personParentFilterScope: ParentFilterScope = {
      flatObjectMetadata: personObjectMetadata,
      alias: 'person',
      relationFieldMetadataId: 'person-company-field-id',
    };

    it('compares with a column of the record the relation filter starts from', () => {
      const node = getSql(
        recordFilterEntries(
          { lastContactAt: { lteField: 'people.updatedAt' } },
          personParentFilterScope,
        ),
      );

      expect(node.sql).toBe(
        '"company"."lastContactAt" <= "person"."updatedAt"',
      );
    });

    it('rejects a relation reference outside a relation filter', () => {
      expect(() =>
        recordFilterEntries({ lastContactAt: { ltField: 'people.updatedAt' } }),
      ).toThrow('leads back to the record the relation filter starts from');
    });

    it('rejects a relation that does not lead back to the parent record', () => {
      expect(() =>
        recordFilterEntries(
          { lastContactAt: { ltField: 'accountOwner.updatedAt' } },
          personParentFilterScope,
        ),
      ).toThrow('leads back to the record the relation filter starts from');
    });

    it('rejects a field that does not exist rather than writing it into the query', () => {
      expect(() =>
        recordFilterEntries({
          lastContactAt: { gtField: 'createdAt"; DROP TABLE company; --' },
        }),
      ).toThrow('was not found');
    });

    it('rejects a referenced field the role cannot read', () => {
      const { queryBuilder: restrictedQueryBuilder } = buildQueryBuilder({
        recordReadRestrictions: {
          ...NO_RECORD_READ_RESTRICTIONS,
          unreadableFieldMetadataIds: new Set([createdAtField.id]),
        },
      });

      expect(() =>
        recordFilterEntries(
          { lastContactAt: { gtField: 'createdAt' } },
          undefined,
          restrictedQueryBuilder,
        ),
      ).toThrow(PermissionsException);
    });
  });
});
