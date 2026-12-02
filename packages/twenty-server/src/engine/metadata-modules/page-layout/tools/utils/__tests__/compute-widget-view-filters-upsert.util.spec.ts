import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  RelationType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { computeWidgetViewFiltersUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-filters-upsert.util';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const OPPORTUNITY_OBJECT_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_OBJECT_ID = '22222222-2222-4222-8222-222222222222';
const OPPORTUNITY_COMPANY_FIELD_ID = '33333333-3333-4333-8333-333333333333';
const OPPORTUNITY_NAME_FIELD_ID = '44444444-4444-4444-8444-444444444444';
const OPPORTUNITY_STAGE_FIELD_ID = '55555555-5555-4555-8555-555555555555';
const OPPORTUNITY_AMOUNT_FIELD_ID = '66666666-6666-4666-8666-666666666666';
const COMPANY_NAME_FIELD_ID = '77777777-7777-4777-8777-777777777777';
const COMPANY_EMPLOYEES_FIELD_ID = '88888888-8888-4888-8888-888888888888';
const VIEW_ID = '99999999-9999-4999-8999-999999999999';
const ANCHOR_FILTER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_FILTER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const EXISTING_FILTER_GROUP_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const OTHER_VIEW_FILTER_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const COMPANY_RECORD_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const NOW = '2026-11-01T00:00:00.000Z';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const ANCHOR_STRING_VALUE =
  '{"isCurrentRecordSelected":true,"selectedRecordIds":[]}';
const ANCHOR_OBJECT_VALUE = {
  isCurrentRecordSelected: true,
  selectedRecordIds: [],
};

const buildFlatEntityMaps = <TFlatEntity extends SyncableFlatEntity>(
  flatEntities: TFlatEntity[],
) =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });

const buildFlatField = ({
  id,
  objectMetadataId,
  name,
  type,
}: Pick<FlatFieldMetadata, 'id' | 'objectMetadataId' | 'name' | 'type'>) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId,
    name,
    type,
  });

const flatFieldMetadataMaps = buildFlatEntityMaps([
  getFlatFieldMetadataMock({
    id: OPPORTUNITY_COMPANY_FIELD_ID,
    universalIdentifier: OPPORTUNITY_COMPANY_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'company',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  buildFlatField({
    id: OPPORTUNITY_NAME_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
  buildFlatField({
    id: OPPORTUNITY_STAGE_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'stage',
    type: FieldMetadataType.SELECT,
  }),
  buildFlatField({
    id: OPPORTUNITY_AMOUNT_FIELD_ID,
    objectMetadataId: OPPORTUNITY_OBJECT_ID,
    name: 'amount',
    type: FieldMetadataType.CURRENCY,
  }),
  buildFlatField({
    id: COMPANY_NAME_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
  buildFlatField({
    id: COMPANY_EMPLOYEES_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'employees',
    type: FieldMetadataType.NUMBER,
  }),
]);

const opportunityFlatObjectMetadata = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_ID,
  universalIdentifier: OPPORTUNITY_OBJECT_ID,
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
  fieldIds: [
    OPPORTUNITY_COMPANY_FIELD_ID,
    OPPORTUNITY_NAME_FIELD_ID,
    OPPORTUNITY_STAGE_FIELD_ID,
    OPPORTUNITY_AMOUNT_FIELD_ID,
  ],
});

const flatObjectMetadataMaps = buildFlatEntityMaps([
  opportunityFlatObjectMetadata,
  getFlatObjectMetadataMock({
    id: COMPANY_OBJECT_ID,
    universalIdentifier: COMPANY_OBJECT_ID,
    nameSingular: 'company',
    namePlural: 'companies',
    fieldIds: [COMPANY_NAME_FIELD_ID, COMPANY_EMPLOYEES_FIELD_ID],
  }),
]);

const flatView: FlatView = {
  id: VIEW_ID,
  universalIdentifier: VIEW_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  objectMetadataId: OPPORTUNITY_OBJECT_ID,
  name: 'Opportunities',
  icon: 'IconTargetArrow',
  type: ViewType.TABLE_WIDGET,
  key: null,
  position: 0,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  kanbanAggregateOperation: null,
  kanbanAggregateOperationFieldMetadataId: null,
  calendarLayout: null,
  calendarFieldMetadataId: null,
  calendarEndFieldMetadataId: null,
  listPinnedFieldMetadataId: null,
  mainGroupByFieldMetadataId: null,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  presetFilter: null,
  kanbanColumnWidth: null,
  groupLoadLimit: DEFAULT_VIEW_GROUP_LOAD_LIMIT,
  anyFieldFilterValue: null,
  isPrivate: false,
  isActive: true,
  isSystemSideEffect: false,
  createdByUserWorkspaceId: null,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  viewFieldIds: [],
  viewFieldGroupIds: [],
  viewFilterIds: [],
  viewFilterGroupIds: [],
  viewSortIds: [],
  viewGroupIds: [],
  navigationMenuItemIds: [],
  viewFieldUniversalIdentifiers: [],
  viewFieldGroupUniversalIdentifiers: [],
  viewFilterUniversalIdentifiers: [],
  viewFilterGroupUniversalIdentifiers: [],
  viewSortUniversalIdentifiers: [],
  viewGroupUniversalIdentifiers: [],
  navigationMenuItemUniversalIdentifiers: [],
  objectMetadataUniversalIdentifier: OPPORTUNITY_OBJECT_ID,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  universalOverrides: null,
};

const buildFlatViewFilter = (
  flatViewFilter: Pick<FlatViewFilter, 'id' | 'fieldMetadataId' | 'value'> &
    Partial<FlatViewFilter>,
): FlatViewFilter => ({
  universalIdentifier: flatViewFilter.id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  viewId: VIEW_ID,
  viewUniversalIdentifier: VIEW_ID,
  fieldMetadataUniversalIdentifier: flatViewFilter.fieldMetadataId,
  operand: ViewFilterOperand.IS,
  subFieldName: null,
  viewFilterGroupId: null,
  viewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  ...flatViewFilter,
});

const anchorFlatViewFilter = buildFlatViewFilter({
  id: ANCHOR_FILTER_ID,
  fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
  value: ANCHOR_STRING_VALUE,
});

const userFlatViewFilter = buildFlatViewFilter({
  id: USER_FILTER_ID,
  fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
  value: '["WON"]',
});

const existingFlatViewFilterGroup: FlatViewFilterGroup = {
  id: EXISTING_FILTER_GROUP_ID,
  universalIdentifier: EXISTING_FILTER_GROUP_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  viewId: VIEW_ID,
  viewUniversalIdentifier: VIEW_ID,
  logicalOperator: ViewFilterGroupLogicalOperator.AND,
  parentViewFilterGroupId: null,
  parentViewFilterGroupUniversalIdentifier: null,
  positionInViewFilterGroup: null,
  viewFilterIds: [],
  viewFilterUniversalIdentifiers: [],
  childViewFilterGroupIds: [],
  childViewFilterGroupUniversalIdentifiers: [],
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const buildSnapshot = ({
  viewFilters = [anchorFlatViewFilter, userFlatViewFilter],
  viewFilterGroups = [existingFlatViewFilterGroup],
}: Partial<
  Pick<WidgetViewSnapshot, 'viewFilters' | 'viewFilterGroups'>
> = {}): WidgetViewSnapshot => ({
  flatView,
  flatObjectMetadata: opportunityFlatObjectMetadata,
  activeViewFields: [],
  viewFilters,
  viewFilterGroups,
  viewSorts: [],
});

type ComputeWidgetViewFiltersUpsertArgs = Parameters<
  typeof computeWidgetViewFiltersUpsert
>[0];

type WidgetViewFilterValue =
  ComputeWidgetViewFiltersUpsertArgs['filters'][number]['value'];

const compute = ({
  filters,
  filterGroups,
  snapshot = buildSnapshot(),
}: Pick<ComputeWidgetViewFiltersUpsertArgs, 'filters' | 'filterGroups'> & {
  snapshot?: WidgetViewSnapshot;
}) =>
  computeWidgetViewFiltersUpsert({
    filters,
    filterGroups,
    snapshot,
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
  });

const EXPECTED_ANCHOR_VIEW_FILTER = {
  id: ANCHOR_FILTER_ID,
  fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
  operand: ViewFilterOperand.IS,
  value: ANCHOR_STRING_VALUE,
  viewFilterGroupId: null,
  positionInViewFilterGroup: null,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
};

describe('computeWidgetViewFiltersUpsert', () => {
  describe('record scope filter', () => {
    it.each<{ valueKind: string; anchorValue: FlatViewFilter['value'] }>([
      { valueKind: 'string', anchorValue: ANCHOR_STRING_VALUE },
      { valueKind: 'object', anchorValue: ANCHOR_OBJECT_VALUE },
    ])(
      're-sends a $valueKind-valued record scope filter unchanged before the user filters',
      ({ anchorValue }) => {
        const { viewFilters } = compute({
          filters: [
            {
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: ['WON'],
            },
          ],
          snapshot: buildSnapshot({
            viewFilters: [
              buildFlatViewFilter({
                id: ANCHOR_FILTER_ID,
                fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
                value: anchorValue,
              }),
            ],
          }),
        });

        expect(viewFilters).toEqual([
          { ...EXPECTED_ANCHOR_VIEW_FILTER, value: anchorValue },
          {
            fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
            operand: ViewFilterOperand.IS,
            value: '["WON"]',
            viewFilterGroupId: null,
            positionInViewFilterGroup: null,
            subFieldName: null,
            relationTargetFieldMetadataId: null,
          },
        ]);
      },
    );

    it('keeps only the record scope filter when filters is empty', () => {
      expect(compute({ filters: [] })).toEqual({
        viewFilters: [EXPECTED_ANCHOR_VIEW_FILTER],
        viewFilterGroups: [],
      });
    });

    it('refuses to edit filters when the record scope filter sits inside a filter group', () => {
      expect(() =>
        compute({
          filters: [],
          snapshot: buildSnapshot({
            viewFilters: [
              buildFlatViewFilter({
                id: ANCHOR_FILTER_ID,
                fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
                value: ANCHOR_STRING_VALUE,
                viewFilterGroupId: EXISTING_FILTER_GROUP_ID,
                positionInViewFilterGroup: 0,
              }),
            ],
          }),
        }),
      ).toThrow('record scope filter sits inside a filter group');
    });

    it.each<{ valueKind: string; value: WidgetViewFilterValue }>([
      { valueKind: 'string', value: ANCHOR_STRING_VALUE },
      { valueKind: 'object', value: ANCHOR_OBJECT_VALUE },
    ])(
      'refuses a $valueKind filter value that selects the current record',
      ({ value }) => {
        expect(() =>
          compute({
            filters: [
              { fieldName: 'company', operand: ViewFilterOperand.IS, value },
            ],
          }),
        ).toThrow('Filter values cannot use isCurrentRecordSelected');
      },
    );
  });

  describe('filter ids', () => {
    it('keeps the id of a user filter the view already has', () => {
      const { viewFilters } = compute({
        filters: [
          {
            id: USER_FILTER_ID,
            fieldName: 'stage',
            operand: ViewFilterOperand.IS_NOT,
            value: ['LOST'],
          },
        ],
      });

      expect(viewFilters[1]).toEqual({
        id: USER_FILTER_ID,
        fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
        operand: ViewFilterOperand.IS_NOT,
        value: '["LOST"]',
        viewFilterGroupId: null,
        positionInViewFilterGroup: null,
        subFieldName: null,
        relationTargetFieldMetadataId: null,
      });
    });

    it('drops an id that is not a user filter of this view', () => {
      const { viewFilters } = compute({
        filters: [
          {
            id: OTHER_VIEW_FILTER_ID,
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: ['WON'],
          },
        ],
      });

      expect(viewFilters[1]).not.toHaveProperty('id');
    });

    it('never gives the record scope filter id to a user filter', () => {
      const { viewFilters } = compute({
        filters: [
          {
            id: ANCHOR_FILTER_ID,
            fieldName: 'company',
            operand: ViewFilterOperand.IS,
            value: { selectedRecordIds: [COMPANY_RECORD_ID] },
          },
        ],
      });

      expect(viewFilters.map(({ id }) => id)).toEqual([
        ANCHOR_FILTER_ID,
        undefined,
      ]);
    });

    it('refuses an existing filter id used twice', () => {
      expect(() =>
        compute({
          filters: [
            {
              id: USER_FILTER_ID,
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: ['WON'],
            },
            {
              id: USER_FILTER_ID,
              fieldName: 'name',
              operand: ViewFilterOperand.CONTAINS,
              value: 'Acme',
            },
          ],
        }),
      ).toThrow(`Filter id "${USER_FILTER_ID}" is used twice in filters`);
    });
  });

  describe('filter groups', () => {
    it('maps a new group key to a fresh id and points its filters at it', () => {
      const { viewFilters, viewFilterGroups } = compute({
        filters: [
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: ['WON'],
            filterGroupId: 'g1',
          },
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Acme',
            filterGroupId: 'g1',
          },
        ],
        filterGroups: [
          { id: 'g1', logicalOperator: ViewFilterGroupLogicalOperator.OR },
        ],
      });

      const [newFilterGroup] = viewFilterGroups;

      expect(newFilterGroup.id).toMatch(UUID_PATTERN);
      expect(newFilterGroup.id).not.toBe(EXISTING_FILTER_GROUP_ID);
      expect(viewFilterGroups).toEqual([
        {
          id: newFilterGroup.id,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
          parentViewFilterGroupId: null,
          positionInViewFilterGroup: null,
        },
      ]);
      expect(
        viewFilters.slice(1).map(({ viewFilterGroupId }) => viewFilterGroupId),
      ).toEqual([newFilterGroup.id, newFilterGroup.id]);
    });

    it('keeps the id of a group the view already has', () => {
      const { viewFilters, viewFilterGroups } = compute({
        filters: [
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: ['WON'],
            filterGroupId: EXISTING_FILTER_GROUP_ID,
          },
        ],
        filterGroups: [
          {
            id: EXISTING_FILTER_GROUP_ID,
            logicalOperator: ViewFilterGroupLogicalOperator.OR,
          },
        ],
      });

      expect(viewFilterGroups).toEqual([
        {
          id: EXISTING_FILTER_GROUP_ID,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
          parentViewFilterGroupId: null,
          positionInViewFilterGroup: null,
        },
      ]);
      expect(viewFilters[1].viewFilterGroupId).toBe(EXISTING_FILTER_GROUP_ID);
    });

    it('refuses two top-level groups', () => {
      expect(() =>
        compute({
          filters: [],
          filterGroups: [
            { id: 'g1', logicalOperator: ViewFilterGroupLogicalOperator.AND },
            { id: 'g2', logicalOperator: ViewFilterGroupLogicalOperator.OR },
          ],
        }),
      ).toThrow('Only one top-level filter group');
    });

    it('refuses a group nested two levels below the top-level group', () => {
      expect(() =>
        compute({
          filters: [],
          filterGroups: [
            { id: 'g1', logicalOperator: ViewFilterGroupLogicalOperator.AND },
            {
              id: 'g2',
              logicalOperator: ViewFilterGroupLogicalOperator.OR,
              parentFilterGroupId: 'g1',
            },
            {
              id: 'g3',
              logicalOperator: ViewFilterGroupLogicalOperator.AND,
              parentFilterGroupId: 'g2',
            },
          ],
        }),
      ).toThrow('nest one level deep: the parent of "g3"');
    });

    it('refuses a parent group that is not in filterGroups', () => {
      expect(() =>
        compute({
          filters: [],
          filterGroups: [
            { id: 'g1', logicalOperator: ViewFilterGroupLogicalOperator.AND },
            {
              id: 'g2',
              logicalOperator: ViewFilterGroupLogicalOperator.OR,
              parentFilterGroupId: 'g9',
            },
          ],
        }),
      ).toThrow(
        'Filter group "g2" references parentFilterGroupId "g9", which is not in filterGroups',
      );
    });

    it('refuses a group id used twice', () => {
      expect(() =>
        compute({
          filters: [],
          filterGroups: [
            { id: 'g1', logicalOperator: ViewFilterGroupLogicalOperator.AND },
            {
              id: 'g1',
              logicalOperator: ViewFilterGroupLogicalOperator.OR,
              parentFilterGroupId: 'g1',
            },
          ],
        }),
      ).toThrow('Filter group id "g1" is used twice');
    });

    it.each([
      { groupKind: 'an unknown key', filterGroupId: 'g9' },
      {
        groupKind: 'an existing group left out of filterGroups',
        filterGroupId: EXISTING_FILTER_GROUP_ID,
      },
    ])('refuses a filterGroupId that is $groupKind', ({ filterGroupId }) => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: ['WON'],
              filterGroupId,
            },
          ],
        }),
      ).toThrow(
        `Filter on "stage" references filterGroupId "${filterGroupId}", which is not in filterGroups`,
      );
    });

    it('positions filters inside their group and child groups after the filters of their parent', () => {
      const { viewFilters, viewFilterGroups } = compute({
        filters: [
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Acme',
          },
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: ['WON'],
            filterGroupId: 'root',
          },
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS_NOT,
            value: ['LOST'],
            filterGroupId: 'root',
          },
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Corp',
            filterGroupId: 'child-a',
          },
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Inc',
            filterGroupId: 'child-a',
          },
          {
            fieldName: 'amount',
            operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
            value: 1000,
            subFieldName: 'amountMicros',
            filterGroupId: 'child-b',
          },
        ],
        filterGroups: [
          { id: 'root', logicalOperator: ViewFilterGroupLogicalOperator.AND },
          {
            id: 'child-a',
            logicalOperator: ViewFilterGroupLogicalOperator.OR,
            parentFilterGroupId: 'root',
          },
          {
            id: 'child-b',
            logicalOperator: ViewFilterGroupLogicalOperator.OR,
            parentFilterGroupId: 'root',
          },
        ],
      });

      const [rootGroup, childGroupA, childGroupB] = viewFilterGroups;

      expect(
        viewFilters
          .slice(1)
          .map(({ viewFilterGroupId, positionInViewFilterGroup }) => ({
            viewFilterGroupId,
            positionInViewFilterGroup,
          })),
      ).toEqual([
        { viewFilterGroupId: null, positionInViewFilterGroup: null },
        { viewFilterGroupId: rootGroup.id, positionInViewFilterGroup: 0 },
        { viewFilterGroupId: rootGroup.id, positionInViewFilterGroup: 1 },
        { viewFilterGroupId: childGroupA.id, positionInViewFilterGroup: 0 },
        { viewFilterGroupId: childGroupA.id, positionInViewFilterGroup: 1 },
        { viewFilterGroupId: childGroupB.id, positionInViewFilterGroup: 0 },
      ]);
      expect(viewFilterGroups).toEqual([
        {
          id: rootGroup.id,
          logicalOperator: ViewFilterGroupLogicalOperator.AND,
          parentViewFilterGroupId: null,
          positionInViewFilterGroup: null,
        },
        {
          id: childGroupA.id,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
          parentViewFilterGroupId: rootGroup.id,
          positionInViewFilterGroup: 2,
        },
        {
          id: childGroupB.id,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
          parentViewFilterGroupId: rootGroup.id,
          positionInViewFilterGroup: 3,
        },
      ]);
      expect(new Set([rootGroup.id, childGroupA.id, childGroupB.id]).size).toBe(
        3,
      );
    });
  });

  describe('filter values', () => {
    it.each<{ valueKind: string; value: WidgetViewFilterValue }>([
      { valueKind: 'an empty string', value: '' },
      { valueKind: 'a blank string', value: '   ' },
      { valueKind: 'an empty array', value: [] },
      { valueKind: 'an empty object', value: {} },
      { valueKind: 'a serialized empty array', value: '[]' },
    ])(
      'refuses $valueKind for an operand that expects a value',
      ({ value }) => {
        expect(() =>
          compute({
            filters: [
              { fieldName: 'stage', operand: ViewFilterOperand.IS, value },
            ],
          }),
        ).toThrow('Filter on "stage" with operand IS needs a value');
      },
    );

    it('accepts the literal text "{}" on a text field', () => {
      const { viewFilters } = compute({
        filters: [
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: '{}',
          },
        ],
      });

      expect(viewFilters[1]).toMatchObject({
        fieldMetadataId: OPPORTUNITY_NAME_FIELD_ID,
        operand: ViewFilterOperand.CONTAINS,
        value: '{}',
      });
    });

    it('accepts an empty string for IS_EMPTY', () => {
      const { viewFilters } = compute({
        filters: [
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS_EMPTY,
            value: '',
          },
        ],
      });

      expect(viewFilters[1]).toMatchObject({
        fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
        operand: ViewFilterOperand.IS_EMPTY,
        value: '',
      });
    });

    it('stores an empty string for IS_EMPTY when value is omitted', () => {
      const { viewFilters } = compute({
        filters: [{ fieldName: 'stage', operand: ViewFilterOperand.IS_EMPTY }],
      });

      expect(viewFilters[1]).toEqual({
        fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
        operand: ViewFilterOperand.IS_EMPTY,
        value: '',
        viewFilterGroupId: null,
        positionInViewFilterGroup: null,
        subFieldName: null,
        relationTargetFieldMetadataId: null,
      });
    });

    it('refuses an omitted value for an operand that expects one', () => {
      expect(() =>
        compute({
          filters: [{ fieldName: 'stage', operand: ViewFilterOperand.IS }],
        }),
      ).toThrow('Filter on "stage" with operand IS needs a value');
    });

    it('keeps an existing filter sent back with the empty value it already has', () => {
      const { viewFilters } = compute({
        filters: [
          {
            id: USER_FILTER_ID,
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: '',
          },
        ],
        snapshot: buildSnapshot({
          viewFilters: [
            anchorFlatViewFilter,
            buildFlatViewFilter({
              id: USER_FILTER_ID,
              fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
              value: '',
            }),
          ],
        }),
      });

      expect(viewFilters[1]).toMatchObject({
        id: USER_FILTER_ID,
        operand: ViewFilterOperand.IS,
        value: '',
      });
    });

    it('keeps an existing filter sent back with the serialized empty array it already has', () => {
      const { viewFilters } = compute({
        filters: [
          {
            id: USER_FILTER_ID,
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: '[]',
          },
        ],
        snapshot: buildSnapshot({
          viewFilters: [
            anchorFlatViewFilter,
            buildFlatViewFilter({
              id: USER_FILTER_ID,
              fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
              value: '[]',
            }),
          ],
        }),
      });

      expect(viewFilters[1]).toMatchObject({
        id: USER_FILTER_ID,
        value: '[]',
      });
    });

    it('refuses the empty value of an existing filter when its operand changes', () => {
      expect(() =>
        compute({
          filters: [
            {
              id: USER_FILTER_ID,
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: '',
            },
          ],
          snapshot: buildSnapshot({
            viewFilters: [
              anchorFlatViewFilter,
              buildFlatViewFilter({
                id: USER_FILTER_ID,
                fieldMetadataId: OPPORTUNITY_STAGE_FIELD_ID,
                operand: ViewFilterOperand.IS_EMPTY,
                value: '',
              }),
            ],
          }),
        }),
      ).toThrow('Filter on "stage" with operand IS needs a value');
    });

    it('refuses to empty the value of an existing filter that has one', () => {
      expect(() =>
        compute({
          filters: [
            {
              id: USER_FILTER_ID,
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: '',
            },
          ],
        }),
      ).toThrow('Filter on "stage" with operand IS needs a value');
    });

    it('stores array, object and number values as JSON strings and keeps strings as they are', () => {
      const { viewFilters } = compute({
        filters: [
          {
            fieldName: 'stage',
            operand: ViewFilterOperand.IS,
            value: ['WON', 'LOST'],
          },
          {
            fieldName: 'company',
            operand: ViewFilterOperand.IS,
            value: { selectedRecordIds: [COMPANY_RECORD_ID] },
          },
          {
            fieldName: 'amount',
            operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
            value: 1000,
            subFieldName: 'amountMicros',
          },
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Acme',
          },
        ],
      });

      expect(viewFilters.slice(1).map(({ value }) => value)).toEqual([
        '["WON","LOST"]',
        `{"selectedRecordIds":["${COMPANY_RECORD_ID}"]}`,
        '1000',
        'Acme',
      ]);
      expect(viewFilters[3]).toMatchObject({
        fieldMetadataId: OPPORTUNITY_AMOUNT_FIELD_ID,
        subFieldName: 'amountMicros',
      });
    });
  });

  describe('subFieldName', () => {
    it('refuses a sub-field the composite field does not have', () => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'amount',
              operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
              value: 1000,
              subFieldName: 'amount',
            },
          ],
        }),
      ).toThrow('"amount" is not a sub-field of "amount" (CURRENCY)');
    });

    it('refuses a sub-field on a field that is not composite', () => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'stage',
              operand: ViewFilterOperand.IS,
              value: ['WON'],
              subFieldName: 'amountMicros',
            },
          ],
        }),
      ).toThrow(
        'subFieldName only applies to composite fields; "stage" is SELECT',
      );
    });

    it('checks the sub-field against the relation target field', () => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'company',
              operand: ViewFilterOperand.CONTAINS,
              value: 'Acme',
              relationTargetFieldName: 'name',
              subFieldName: 'firstName',
            },
          ],
        }),
      ).toThrow(
        'subFieldName only applies to composite fields; "name" is TEXT',
      );
    });
  });

  describe('relationTargetFieldName', () => {
    it("resolves the field on the relation's target object", () => {
      const { viewFilters } = compute({
        filters: [
          {
            fieldName: 'company',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Acme',
            relationTargetFieldName: 'name',
          },
        ],
      });

      expect(viewFilters[1]).toMatchObject({
        fieldMetadataId: OPPORTUNITY_COMPANY_FIELD_ID,
        relationTargetFieldMetadataId: COMPANY_NAME_FIELD_ID,
      });
    });

    it('refuses a field that only exists on the view object', () => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'company',
              operand: ViewFilterOperand.IS,
              value: ['WON'],
              relationTargetFieldName: 'stage',
            },
          ],
        }),
      ).toThrow('Field "stage" not found on company');
    });

    it('refuses relationTargetFieldName on a field that is not a relation', () => {
      expect(() =>
        compute({
          filters: [
            {
              fieldName: 'name',
              operand: ViewFilterOperand.CONTAINS,
              value: 'Acme',
              relationTargetFieldName: 'name',
            },
          ],
        }),
      ).toThrow(
        'relationTargetFieldName only applies to relation fields; "name" is TEXT',
      );
    });
  });
});
