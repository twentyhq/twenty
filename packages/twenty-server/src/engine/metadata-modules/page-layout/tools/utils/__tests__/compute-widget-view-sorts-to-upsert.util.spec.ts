import {
  FieldMetadataType,
  RelationType,
  ViewSortDirection,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { computeWidgetViewSortsToUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-sorts-to-upsert.util';
import { fromFlatViewSortToViewSortDto } from 'src/engine/metadata-modules/view-sort/utils/from-flat-view-sort-to-view-sort-dto.util';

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

const snapshot = {
  objectMetadata: companyFlatObjectMetadata,
  viewSorts: [fromFlatViewSortToViewSortDto(createdAtViewSort)],
};

const nameViewSort: FlatViewSort = {
  ...createdAtViewSort,
  id: NAME_VIEW_SORT_ID,
  universalIdentifier: NAME_VIEW_SORT_ID,
  fieldMetadataId: NAME_FIELD_ID,
  fieldMetadataUniversalIdentifier: NAME_FIELD_ID,
  direction: ViewSortDirection.ASC,
};

const twoSortsSnapshot = {
  ...snapshot,
  viewSorts: [createdAtViewSort, nameViewSort].map(
    fromFlatViewSortToViewSortDto,
  ),
};

describe('computeWidgetViewSortsToUpsert', () => {
  it('keeps the id of the existing sort on the same field', () => {
    const result = computeWidgetViewSortsToUpsert({
      sorts: [{ fieldName: 'createdAt', direction: ViewSortDirection.ASC }],
      view: snapshot,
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
    const result = computeWidgetViewSortsToUpsert({
      sorts: [
        { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
        { fieldName: 'name', direction: ViewSortDirection.DESC },
      ],
      view: snapshot,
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
      computeWidgetViewSortsToUpsert({
        sorts: [
          { fieldName: 'name', direction: ViewSortDirection.DESC },
          { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
        ],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('send sorts [] first');
  });

  it.each([
    { relationTargetFieldMetadataId: NAME_FIELD_ID },
    { subFieldName: 'firstName' },
  ])(
    'refuses to clear a sort with a target the tool cannot recreate',
    (target) => {
      expect(() =>
        computeWidgetViewSortsToUpsert({
          sorts: [],
          view: {
            ...snapshot,
            viewSorts: [{ ...snapshot.viewSorts[0], ...target }],
          },
          flatFieldMetadataMaps,
        }),
      ).toThrow('Edit its sorts in Edit Layout');
    },
  );

  it('keeps the existing lookup sort id when its direction changes', () => {
    const lookupSort = {
      ...snapshot.viewSorts[0],
      fieldMetadataId: ACCOUNT_OWNER_FIELD_ID,
      relationTargetFieldMetadataId: NAME_FIELD_ID,
    };
    expect(
      computeWidgetViewSortsToUpsert({
        sorts: [
          {
            fieldName: 'accountOwner',
            direction: ViewSortDirection.ASC,
            relationTargetFieldName: 'name',
            subFieldName: null,
          },
        ],
        view: { ...snapshot, viewSorts: [lookupSort] },
        flatFieldMetadataMaps,
      }),
    ).toEqual([
      {
        id: lookupSort.id,
        fieldMetadataId: ACCOUNT_OWNER_FIELD_ID,
        direction: ViewSortDirection.ASC,
      },
    ]);
  });

  it('refuses to create a lookup sort as a plain sort', () => {
    expect(() =>
      computeWidgetViewSortsToUpsert({
        sorts: [
          {
            fieldName: 'accountOwner',
            direction: ViewSortDirection.ASC,
            relationTargetFieldName: 'name',
          },
        ],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('sort targets in Edit Layout');
  });

  it('returns no sorts for an empty list', () => {
    expect(
      computeWidgetViewSortsToUpsert({
        sorts: [],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toEqual([]);
  });

  it('allows sorting on a many-to-one relation field', () => {
    const result = computeWidgetViewSortsToUpsert({
      sorts: [{ fieldName: 'accountOwner', direction: ViewSortDirection.ASC }],
      view: snapshot,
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
      computeWidgetViewSortsToUpsert({
        sorts: [
          { fieldName: 'name', direction: ViewSortDirection.ASC },
          { fieldName: 'name', direction: ViewSortDirection.DESC },
        ],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "name" is listed twice in sorts');
  });

  it('throws when the field type cannot be sorted on', () => {
    expect(() =>
      computeWidgetViewSortsToUpsert({
        sorts: [{ fieldName: 'bio', direction: ViewSortDirection.ASC }],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "bio" (RICH_TEXT) cannot be sorted on');
  });

  it('throws when the field is a one-to-many relation', () => {
    expect(() =>
      computeWidgetViewSortsToUpsert({
        sorts: [{ fieldName: 'people', direction: ViewSortDirection.ASC }],
        view: snapshot,
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "people" (RELATION) cannot be sorted on');
  });

  describe('with two existing sorts', () => {
    it('refuses existing sorts sent out of their current order', () => {
      expect(() =>
        computeWidgetViewSortsToUpsert({
          sorts: [
            { fieldName: 'name', direction: ViewSortDirection.ASC },
            { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          ],
          view: twoSortsSnapshot,
          flatFieldMetadataMaps,
        }),
      ).toThrow('send sorts [] first');
    });

    it('keeps the id of the first sort when the second one is removed', () => {
      expect(
        computeWidgetViewSortsToUpsert({
          sorts: [
            { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          ],
          view: twoSortsSnapshot,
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
      const result = computeWidgetViewSortsToUpsert({
        sorts: [
          { fieldName: 'createdAt', direction: ViewSortDirection.DESC },
          { fieldName: 'name', direction: ViewSortDirection.ASC },
          { fieldName: 'accountOwner', direction: ViewSortDirection.ASC },
        ],
        view: twoSortsSnapshot,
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

    it.each([
      { relationTargetFieldMetadataId: NAME_FIELD_ID },
      { subFieldName: 'firstName' },
    ])(
      'refuses to clear a sort with a target the tool cannot recreate',
      (target) => {
        expect(() =>
          computeWidgetViewSortsToUpsert({
            sorts: [],
            view: {
              ...snapshot,
              viewSorts: [{ ...snapshot.viewSorts[0], ...target }],
            },
            flatFieldMetadataMaps,
          }),
        ).toThrow('Edit its sorts in Edit Layout');
      },
    );

    it('returns no sorts for an empty list', () => {
      expect(
        computeWidgetViewSortsToUpsert({
          sorts: [],
          view: twoSortsSnapshot,
          flatFieldMetadataMaps,
        }),
      ).toEqual([]);
    });
  });
});
