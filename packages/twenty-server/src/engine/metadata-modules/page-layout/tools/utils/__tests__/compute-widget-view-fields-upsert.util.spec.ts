import { DEFAULT_VIEW_GROUP_LOAD_LIMIT } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { computeWidgetViewFieldsUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-fields-upsert.util';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const COMPANY_OBJECT_ID = '11111111-1111-4111-8111-111111111111';
const VIEW_ID = '22222222-2222-4222-8222-222222222222';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const NAME_FIELD_ID = '30000000-0000-4000-8000-000000000001';
const DOMAIN_NAME_FIELD_ID = '30000000-0000-4000-8000-000000000002';
const EMPLOYEES_FIELD_ID = '30000000-0000-4000-8000-000000000003';
const CITY_FIELD_ID = '30000000-0000-4000-8000-000000000004';
const TAGLINE_FIELD_ID = '30000000-0000-4000-8000-000000000005';
const LINKEDIN_LINK_FIELD_ID = '30000000-0000-4000-8000-000000000006';

const NAME_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000001';
const DOMAIN_NAME_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000002';
const EMPLOYEES_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000003';
const CITY_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000004';
const LINKEDIN_LINK_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000006';
const EXTRA_EMPLOYEES_VIEW_FIELD_ID = '40000000-0000-4000-8000-000000000007';

const buildField = ({
  id,
  name,
  type,
}: {
  id: string;
  name: string;
  type: FieldMetadataType;
}) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId: COMPANY_OBJECT_ID,
    name,
    type,
  });

const companyFields = [
  buildField({
    id: NAME_FIELD_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
  buildField({
    id: DOMAIN_NAME_FIELD_ID,
    name: 'domainName',
    type: FieldMetadataType.LINKS,
  }),
  buildField({
    id: EMPLOYEES_FIELD_ID,
    name: 'employees',
    type: FieldMetadataType.NUMBER,
  }),
  buildField({
    id: CITY_FIELD_ID,
    name: 'city',
    type: FieldMetadataType.TEXT,
  }),
  buildField({
    id: TAGLINE_FIELD_ID,
    name: 'tagline',
    type: FieldMetadataType.TEXT,
  }),
  buildField({
    id: LINKEDIN_LINK_FIELD_ID,
    name: 'linkedinLink',
    type: FieldMetadataType.LINKS,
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
  viewSortIds: [],
  viewSortUniversalIdentifiers: [],
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  deletedAt: null,
};

const buildViewField = ({
  id,
  fieldMetadataId,
  position,
  isVisible = true,
  isActive = true,
  isCanonical = true,
}: {
  id: string;
  fieldMetadataId: string;
  position: number;
  isVisible?: boolean;
  isActive?: boolean;
  isCanonical?: boolean;
}): FlatViewField => ({
  id,
  universalIdentifier: id,
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION_ID,
  applicationUniversalIdentifier: APPLICATION_ID,
  fieldMetadataId,
  fieldMetadataUniversalIdentifier: fieldMetadataId,
  viewId: VIEW_ID,
  viewUniversalIdentifier: VIEW_ID,
  viewFieldGroupId: null,
  viewFieldGroupUniversalIdentifier: null,
  isVisible,
  size: 180,
  position,
  aggregateOperation: null,
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  relationScope: null,
  universalRelationScope: null,
  label: null,
  isActive,
  isSystemSideEffect: false,
  isCanonical,
  overrides: null,
  universalOverrides: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  deletedAt: null,
});

const nameViewField = buildViewField({
  id: NAME_VIEW_FIELD_ID,
  fieldMetadataId: NAME_FIELD_ID,
  position: 0,
});
const domainNameViewField = buildViewField({
  id: DOMAIN_NAME_VIEW_FIELD_ID,
  fieldMetadataId: DOMAIN_NAME_FIELD_ID,
  position: 1,
});
const employeesViewField = buildViewField({
  id: EMPLOYEES_VIEW_FIELD_ID,
  fieldMetadataId: EMPLOYEES_FIELD_ID,
  position: 2,
});
const cityViewField = buildViewField({
  id: CITY_VIEW_FIELD_ID,
  fieldMetadataId: CITY_FIELD_ID,
  position: 3,
  isVisible: false,
});
const removedLinkedinLinkViewField = buildViewField({
  id: LINKEDIN_LINK_VIEW_FIELD_ID,
  fieldMetadataId: LINKEDIN_LINK_FIELD_ID,
  position: 4,
  isActive: false,
});

const extraEmployeesViewField = buildViewField({
  id: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
  fieldMetadataId: EMPLOYEES_FIELD_ID,
  position: 5,
  isCanonical: false,
});

const snapshotWithExtraColumn = () =>
  buildSnapshot([
    nameViewField,
    domainNameViewField,
    employeesViewField,
    cityViewField,
    extraEmployeesViewField,
  ]);

const buildSnapshot = (
  viewFields: FlatViewField[] = [
    nameViewField,
    domainNameViewField,
    employeesViewField,
    cityViewField,
    removedLinkedinLinkViewField,
  ],
): WidgetViewSnapshot => ({
  flatView: widgetFlatView,
  flatObjectMetadata: companyFlatObjectMetadata,
  activeViewFields: viewFields.filter(({ isActive }) => isActive),
  inactiveViewFields: viewFields.filter(({ isActive }) => !isActive),
  viewFilters: [],
  viewFilterGroups: [],
  viewSorts: [],
});

describe('computeWidgetViewFieldsUpsert', () => {
  it('shows the listed fields in input order', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [
        { fieldName: 'name' },
        { fieldName: 'employees' },
        { fieldName: 'city' },
        { fieldName: 'domainName' },
      ],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 1 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 2 },
      { viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID, isVisible: true, position: 3 },
    ]);
  });

  it('hides unlisted rows after the listed fields and keeps their view field ids', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [{ fieldName: 'name' }, { fieldName: 'city' }],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 1 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 2,
      },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: false, position: 3 },
    ]);
  });

  it('pins the label identifier field first and visible when it is not listed', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [{ fieldName: 'employees' }],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 1 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 2,
      },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: false, position: 3 },
    ]);
  });

  it('pins the label identifier field first when it is listed last', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [
        { fieldName: 'city' },
        { fieldName: 'employees' },
        { fieldName: 'name' },
      ],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 1 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 2 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 3,
      },
    ]);
  });

  it('adds a visible label identifier entry when the view has no row for it', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [{ fieldName: 'city' }],
      snapshot: buildSnapshot([
        domainNameViewField,
        employeesViewField,
        cityViewField,
      ]),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { fieldMetadataId: NAME_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 1 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 2,
      },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: false, position: 3 },
    ]);
  });

  it('creates an entry by field metadata id for a listed field without a view field row', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [
        { fieldName: 'name' },
        { fieldName: 'tagline' },
        { fieldName: 'employees' },
      ],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { fieldMetadataId: TAGLINE_FIELD_ID, isVisible: true, position: 1 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 2 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 3,
      },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: false, position: 4 },
    ]);
    expect(result[1]).not.toHaveProperty('viewFieldId');
  });

  it('sends a size only for the fields given one', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [{ fieldName: 'name' }, { fieldName: 'city', size: 240 }],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      {
        viewFieldId: CITY_VIEW_FIELD_ID,
        isVisible: true,
        position: 1,
        size: 240,
      },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 2,
      },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: false, position: 3 },
    ]);
    expect(result[0]).not.toHaveProperty('size');
  });

  it('keeps a listed field with isVisible false hidden at its position in the list', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [
        { fieldName: 'name' },
        { fieldName: 'employees', isVisible: false },
        { fieldName: 'tagline', isVisible: false },
        { fieldName: 'city' },
      ],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: false, position: 1 },
      { fieldMetadataId: TAGLINE_FIELD_ID, isVisible: false, position: 2 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 3 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 4,
      },
    ]);
  });

  it('shows a listed field the view hides when isVisible is omitted', () => {
    const result = computeWidgetViewFieldsUpsert({
      fields: [
        { fieldName: 'name' },
        { fieldName: 'city' },
        { fieldName: 'employees', isVisible: true },
      ],
      snapshot: buildSnapshot(),
      flatFieldMetadataMaps,
    });

    expect(result).toEqual([
      { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
      { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 1 },
      { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 2 },
      {
        viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
        isVisible: false,
        position: 3,
      },
    ]);
  });

  it('throws when every listed field has isVisible false', () => {
    expect(() =>
      computeWidgetViewFieldsUpsert({
        fields: [
          { fieldName: 'employees', isVisible: false },
          { fieldName: 'city', isVisible: false },
        ],
        snapshot: buildSnapshot(),
        flatFieldMetadataMaps,
      }),
    ).toThrow('only hidden fields');
  });

  it('throws when fields is empty', () => {
    expect(() =>
      computeWidgetViewFieldsUpsert({
        fields: [],
        snapshot: buildSnapshot(),
        flatFieldMetadataMaps,
      }),
    ).toThrow('an empty list');
  });

  it('throws when a field is listed twice', () => {
    expect(() =>
      computeWidgetViewFieldsUpsert({
        fields: [
          { fieldName: 'city' },
          { fieldName: 'name' },
          { fieldName: 'city' },
        ],
        snapshot: buildSnapshot(),
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "city" is listed twice in fields');
  });

  it('throws when a listed field only has an inactive view field row', () => {
    expect(() =>
      computeWidgetViewFieldsUpsert({
        fields: [{ fieldName: 'name' }, { fieldName: 'linkedinLink' }],
        snapshot: buildSnapshot(),
        flatFieldMetadataMaps,
      }),
    ).toThrow('Field "linkedinLink" was removed from this widget');
  });

  it('throws when the unlisted label identifier field only has an inactive view field row', () => {
    expect(() =>
      computeWidgetViewFieldsUpsert({
        fields: [{ fieldName: 'city' }],
        snapshot: buildSnapshot([
          buildViewField({
            id: NAME_VIEW_FIELD_ID,
            fieldMetadataId: NAME_FIELD_ID,
            position: 0,
            isActive: false,
          }),
          domainNameViewField,
          cityViewField,
        ]),
        flatFieldMetadataMaps,
      }),
    ).toThrow('The record name field was removed from this widget');
  });

  describe('extra columns', () => {
    it('keeps an extra column at its listed position next to the regular column of the same field', () => {
      const result = computeWidgetViewFieldsUpsert({
        fields: [
          { fieldName: 'name' },
          { fieldName: 'employees' },
          {
            fieldName: 'employees',
            extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
          },
          { fieldName: 'domainName' },
          { fieldName: 'city' },
        ],
        snapshot: snapshotWithExtraColumn(),
        flatFieldMetadataMaps,
      });

      expect(result).toEqual([
        { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
        { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: true, position: 1 },
        {
          viewFieldId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
          isVisible: true,
          position: 2,
        },
        {
          viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
          isVisible: true,
          position: 3,
        },
        { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: true, position: 4 },
      ]);
    });

    it('hides an extra column left out of the list', () => {
      const result = computeWidgetViewFieldsUpsert({
        fields: [
          { fieldName: 'name' },
          { fieldName: 'employees' },
          { fieldName: 'domainName' },
          { fieldName: 'city' },
        ],
        snapshot: snapshotWithExtraColumn(),
        flatFieldMetadataMaps,
      });

      expect(result).toContainEqual({
        viewFieldId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
        isVisible: false,
        position: 4,
      });
    });

    it('hides the regular column of a field when only its extra column is listed', () => {
      const result = computeWidgetViewFieldsUpsert({
        fields: [
          { fieldName: 'name' },
          {
            fieldName: 'employees',
            extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
          },
        ],
        snapshot: snapshotWithExtraColumn(),
        flatFieldMetadataMaps,
      });

      expect(result).toEqual([
        { viewFieldId: NAME_VIEW_FIELD_ID, isVisible: true, position: 0 },
        {
          viewFieldId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
          isVisible: true,
          position: 1,
        },
        {
          viewFieldId: DOMAIN_NAME_VIEW_FIELD_ID,
          isVisible: false,
          position: 2,
        },
        { viewFieldId: EMPLOYEES_VIEW_FIELD_ID, isVisible: false, position: 3 },
        { viewFieldId: CITY_VIEW_FIELD_ID, isVisible: false, position: 4 },
      ]);
    });

    it('refuses an extraColumnId that is not an extra column of the listed field', () => {
      expect(() =>
        computeWidgetViewFieldsUpsert({
          fields: [
            { fieldName: 'name' },
            { fieldName: 'city', extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID },
          ],
          snapshot: snapshotWithExtraColumn(),
          flatFieldMetadataMaps,
        }),
      ).toThrow(
        `Field "city" has no extra column "${EXTRA_EMPLOYEES_VIEW_FIELD_ID}"`,
      );
    });

    it('refuses an extraColumnId on the label identifier field', () => {
      expect(() =>
        computeWidgetViewFieldsUpsert({
          fields: [
            { fieldName: 'name', extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID },
            { fieldName: 'city' },
          ],
          snapshot: snapshotWithExtraColumn(),
          flatFieldMetadataMaps,
        }),
      ).toThrow('Field "name" is the record name field');
    });

    it('refuses an extra column listed twice', () => {
      expect(() =>
        computeWidgetViewFieldsUpsert({
          fields: [
            {
              fieldName: 'employees',
              extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
            },
            {
              fieldName: 'employees',
              extraColumnId: EXTRA_EMPLOYEES_VIEW_FIELD_ID,
            },
          ],
          snapshot: snapshotWithExtraColumn(),
          flatFieldMetadataMaps,
        }),
      ).toThrow(
        `Extra column "${EXTRA_EMPLOYEES_VIEW_FIELD_ID}" is listed twice in fields`,
      );
    });
  });
});
