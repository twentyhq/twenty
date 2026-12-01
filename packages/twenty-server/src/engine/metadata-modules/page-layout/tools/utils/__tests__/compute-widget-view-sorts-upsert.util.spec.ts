import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  RelationType,
  ViewOpenRecordIn,
  ViewSortDirection,
  ViewType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { computeWidgetViewSortsUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-sorts-upsert.util';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const COMPANY_OBJECT_ID = '11111111-1111-4111-8111-111111111111';
const PERSON_OBJECT_ID = '11111111-1111-4111-8111-111111111112';
const WORKSPACE_MEMBER_OBJECT_ID = '11111111-1111-4111-8111-111111111113';
const VIEW_ID = '22222222-2222-4222-8222-222222222222';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const NAME_FIELD_ID = '30000000-0000-4000-8000-000000000001';
const CREATED_AT_FIELD_ID = '30000000-0000-4000-8000-000000000002';
const BIO_FIELD_ID = '30000000-0000-4000-8000-000000000003';
const ACCOUNT_OWNER_FIELD_ID = '30000000-0000-4000-8000-000000000004';
const PEOPLE_FIELD_ID = '30000000-0000-4000-8000-000000000005';

const CREATED_AT_VIEW_SORT_ID = '50000000-0000-4000-8000-000000000001';
const NAME_VIEW_SORT_ID = '50000000-0000-4000-8000-000000000002';

const companyFields = [
  getFlatFieldMetadataMock({
    id: NAME_FIELD_ID,
    universalIdentifier: NAME_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
  getFlatFieldMetadataMock({
    id: CREATED_AT_FIELD_ID,
    universalIdentifier: CREATED_AT_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'createdAt',
    type: FieldMetadataType.DATE_TIME,
  }),
  getFlatFieldMetadataMock({
    id: BIO_FIELD_ID,
    universalIdentifier: BIO_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'bio',
    type: FieldMetadataType.RICH_TEXT,
  }),
  getFlatFieldMetadataMock({
    id: ACCOUNT_OWNER_FIELD_ID,
    universalIdentifier: ACCOUNT_OWNER_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'accountOwner',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'accountOwnerId',
    },
  }),
  getFlatFieldMetadataMock({
    id: PEOPLE_FIELD_ID,
    universalIdentifier: PEOPLE_FIELD_ID,
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'people',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: PERSON_OBJECT_ID,
    settings: {
      relationType: RelationType.ONE_TO_MANY,
    },
  }),
];

const flatFieldMetadataMaps = companyFields.reduce<
  FlatEntityMaps<FlatFieldMetadata>
>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const companyFlatObjectMetadata = getFlatObjectMetadataMock({
  id: COMPANY_OBJECT_ID,
  universalIdentifier: COMPANY_OBJECT_ID,
  nameSingular: 'company',
  namePlural: 'companies',
  fieldIds: companyFields.map(({ id }) => id),
  labelIdentifierFieldMetadataId: NAME_FIELD_ID,
});

const widgetFlatView: FlatView = {
  id: VIEW_ID,
  universalIdentifier: VIEW_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  workspaceId: WORKSPACE_ID,
  objectMetadataId: COMPANY_OBJECT_ID,
  objectMetadataUniversalIdentifier: COMPANY_OBJECT_ID,
  name: 'Companies',
  type: ViewType.TABLE_WIDGET,
  key: null,
  icon: 'IconTable',
  position: 0,
  isCompact: false,
  openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
  kanbanAggregateOperation: null,
  kanbanAggregateOperationFieldMetadataId: null,
  kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
  mainGroupByFieldMetadataId: null,
  mainGroupByFieldMetadataUniversalIdentifier: null,
  shouldHideEmptyGroups: false,
  shouldDisplayGroupsAsTabs: false,
  kanbanColumnWidth: null,
  groupLoadLimit: DEFAULT_VIEW_GROUP_LOAD_LIMIT,
  calendarLayout: null,
  calendarFieldMetadataId: null,
  calendarFieldMetadataUniversalIdentifier: null,
  calendarEndFieldMetadataId: null,
  calendarEndFieldMetadataUniversalIdentifier: null,
  listPinnedFieldMetadataId: null,
  listPinnedFieldMetadataUniversalIdentifier: null,
  anyFieldFilterValue: null,
  presetFilter: null,
  isPrivate: false,
  createdByUserWorkspaceId: null,
  isActive: true,
  isSystemSideEffect: false,
  overrides: null,
  universalOverrides: null,
  viewFieldIds: [],
  viewFieldUniversalIdentifiers: [],
  viewFieldGroupIds: [],
  viewFieldGroupUniversalIdentifiers: [],
  viewFilterIds: [],
  viewFilterUniversalIdentifiers: [],
  viewGroupIds: [],
  viewGroupUniversalIdentifiers: [],
  viewFilterGroupIds: [],
  viewFilterGroupUniversalIdentifiers: [],
  viewSortIds: [CREATED_AT_VIEW_SORT_ID],
  viewSortUniversalIdentifiers: [CREATED_AT_VIEW_SORT_ID],
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  deletedAt: null,
};

const createdAtViewSort: FlatViewSort = {
  id: CREATED_AT_VIEW_SORT_ID,
  universalIdentifier: CREATED_AT_VIEW_SORT_ID,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  fieldMetadataId: CREATED_AT_FIELD_ID,
  fieldMetadataUniversalIdentifier: CREATED_AT_FIELD_ID,
  viewId: VIEW_ID,
  viewUniversalIdentifier: VIEW_ID,
  direction: ViewSortDirection.DESC,
  subFieldName: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const snapshot: WidgetViewSnapshot = {
  flatView: widgetFlatView,
  flatObjectMetadata: companyFlatObjectMetadata,
  activeViewFields: [],
  inactiveViewFields: [],
  viewFilters: [],
  viewFilterGroups: [],
  viewSorts: [createdAtViewSort],
};

const nameViewSort: FlatViewSort = {
  ...createdAtViewSort,
  id: NAME_VIEW_SORT_ID,
  universalIdentifier: NAME_VIEW_SORT_ID,
  fieldMetadataId: NAME_FIELD_ID,
  fieldMetadataUniversalIdentifier: NAME_FIELD_ID,
  direction: ViewSortDirection.ASC,
};

const twoSortsSnapshot: WidgetViewSnapshot = {
  ...snapshot,
  flatView: {
    ...widgetFlatView,
    viewSortIds: [CREATED_AT_VIEW_SORT_ID, NAME_VIEW_SORT_ID],
    viewSortUniversalIdentifiers: [CREATED_AT_VIEW_SORT_ID, NAME_VIEW_SORT_ID],
  },
  viewSorts: [createdAtViewSort, nameViewSort],
};

describe('computeWidgetViewSortsUpsert', () => {
  it('keeps the id of the existing sort on the same field', () => {
    const result = computeWidgetViewSortsUpsert({
      sorts: [{ fieldName: 'createdAt', direction: ViewSortDirection.ASC }],
      snapshot,
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      {
        id: CREATED_AT_VIEW_SORT_ID,
        fieldMetadataId: CREATED_AT_FIELD_ID,
        direction: ViewSortDirection.ASC,
      },
    ]);
  });

  it('sends a sort on a field without an existing sort with no id', () => {
    const result = computeWidgetViewSortsUpsert({
      sorts: [
        { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
        { fieldName: 'name', direction: ViewSortDirection.DESC },
      ],
      snapshot,
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      {
        id: CREATED_AT_VIEW_SORT_ID,
        fieldMetadataId: CREATED_AT_FIELD_ID,
        direction: ViewSortDirection.DESC,
      },
      { fieldMetadataId: NAME_FIELD_ID, direction: ViewSortDirection.DESC },
    ]);
    expect(result[1]).not.toHaveProperty('id');
  });

  it('refuses a new sort placed before an existing one', () => {
    expect(() =>
      computeWidgetViewSortsUpsert({
        sorts: [
          { fieldName: 'name', direction: ViewSortDirection.DESC },
          { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
        ],
        snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('send sorts [] first');
  });

  it('returns no sorts for an empty list', () => {
    expect(
      computeWidgetViewSortsUpsert({
        sorts: [],
        snapshot,
        flatFieldMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('allows sorting on a many-to-one relation field', () => {
    const result = computeWidgetViewSortsUpsert({
      sorts: [{ fieldName: 'accountOwner', direction: ViewSortDirection.ASC }],
      snapshot,
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      {
        fieldMetadataId: ACCOUNT_OWNER_FIELD_ID,
        direction: ViewSortDirection.ASC,
      },
    ]);
  });

  it('throws when a field is listed twice', () => {
    expect(() =>
      computeWidgetViewSortsUpsert({
        sorts: [
          { fieldName: 'name', direction: ViewSortDirection.ASC },
          { fieldName: 'name', direction: ViewSortDirection.DESC },
        ],
        snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "name" is listed twice in sorts');
  });

  it('throws when the field type cannot be sorted on', () => {
    expect(() =>
      computeWidgetViewSortsUpsert({
        sorts: [{ fieldName: 'bio', direction: ViewSortDirection.ASC }],
        snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "bio" (RICH_TEXT) cannot be sorted on');
  });

  it('throws when the field is a one-to-many relation', () => {
    expect(() =>
      computeWidgetViewSortsUpsert({
        sorts: [{ fieldName: 'people', direction: ViewSortDirection.ASC }],
        snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "people" (RELATION) cannot be sorted on');
  });

  describe('with two existing sorts', () => {
    it('refuses existing sorts sent out of their current order', () => {
      expect(() =>
        computeWidgetViewSortsUpsert({
          sorts: [
            { fieldName: 'name', direction: ViewSortDirection.ASC },
            { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          ],
          snapshot: twoSortsSnapshot,
          flatFieldMetadataMaps,
        }),
      ).toThrow('send sorts [] first');
    });

    it('keeps the id of the first sort when the second one is removed', () => {
      expect(
        computeWidgetViewSortsUpsert({
          sorts: [
            { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          ],
          snapshot: twoSortsSnapshot,
          flatFieldMetadataMaps,
        }),
      ).toEqual([
        {
          id: CREATED_AT_VIEW_SORT_ID,
          fieldMetadataId: CREATED_AT_FIELD_ID,
          direction: ViewSortDirection.DESC,
        },
      ]);
    });

    it('keeps both ids and adds a new sort without id after them', () => {
      const result = computeWidgetViewSortsUpsert({
        sorts: [
          { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          { fieldName: 'name', direction: ViewSortDirection.ASC },
          { fieldName: 'accountOwner', direction: ViewSortDirection.ASC },
        ],
        snapshot: twoSortsSnapshot,
        flatFieldMetadataMaps,
      });

      expect(result).toEqual([
        {
          id: CREATED_AT_VIEW_SORT_ID,
          fieldMetadataId: CREATED_AT_FIELD_ID,
          direction: ViewSortDirection.DESC,
        },
        {
          id: NAME_VIEW_SORT_ID,
          fieldMetadataId: NAME_FIELD_ID,
          direction: ViewSortDirection.ASC,
        },
        {
          fieldMetadataId: ACCOUNT_OWNER_FIELD_ID,
          direction: ViewSortDirection.ASC,
        },
      ]);
      expect(result[2]).not.toHaveProperty('id');
    });

    it('returns no sorts for an empty list', () => {
      expect(
        computeWidgetViewSortsUpsert({
          sorts: [],
          snapshot: twoSortsSnapshot,
          flatFieldMetadataMaps,
        }),
      ).toEqual([]);
    });
  });
});
