import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type FieldMetadataFormula,
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
  FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import { buildFormulaComputedColumnShapes } from 'src/engine/metadata-modules/formula-field/utils/build-formula-computed-column-shapes.util';

const buildGadgetShapes = () =>
  buildFormulaComputedColumnShapes({
    flatObjectMetadata: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
    flatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
    flatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    schemaName: 'workspace',
  });

const WORKSPACE_MEMBER_EMAIL_FLAT_FIELD_METADATA = getFlatFieldMetadataMock({
  id: 'workspace-member-user-email',
  universalIdentifier: 'workspace-member-user-email-uid',
  name: 'userEmail',
  type: FieldMetadataType.TEXT,
  objectMetadataId: 'workspace-member-object',
  objectMetadataUniversalIdentifier:
    STANDARD_OBJECTS.workspaceMember.universalIdentifier,
});

const WORKSPACE_MEMBER_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  id: 'workspace-member-object',
  universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
  nameSingular: 'workspaceMember',
  fieldIds: [WORKSPACE_MEMBER_EMAIL_FLAT_FIELD_METADATA.id],
  fieldUniversalIdentifiers: [
    WORKSPACE_MEMBER_EMAIL_FLAT_FIELD_METADATA.universalIdentifier,
  ],
});

const READER_EMAIL_FORMULA: FieldMetadataFormula = {
  tree: {
    type: 'FIELD',
    fieldUniversalIdentifier:
      WORKSPACE_MEMBER_EMAIL_FLAT_FIELD_METADATA.universalIdentifier,
    relationFieldUniversalIdentifier:
      EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
  },
};

const READER_EMAIL_SHAPES = {
  computedLookupShapes: [
    {
      alias: 'lookup0',
      targetObjectMetadataId: WORKSPACE_MEMBER_FLAT_OBJECT_METADATA.id,
      recordIdExpression: ':computedColumnCurrentWorkspaceMemberId::uuid',
    },
  ],
  computedColumnShapes: [
    {
      columnName: 'readerEmail',
      sqlType: 'text',
      expression: '"lookup0"."userEmail"',
      dependencies: [
        { alias: 'lookup0', fieldMetadataId: 'workspace-member-user-email' },
      ],
    },
  ],
};

const buildShapesReadingCurrentWorkspaceMember = ({
  formula,
  gadgetFlatFieldMetadatas = [],
}: {
  formula: FieldMetadataFormula;
  gadgetFlatFieldMetadatas?: FlatFieldMetadata[];
}) => {
  const readerEmailFlatFieldMetadata = getFlatFieldMetadataMock({
    id: 'gadget-reader-email',
    universalIdentifier: 'gadget-reader-email-uid',
    name: 'readerEmail',
    type: FieldMetadataType.TEXT,
    objectMetadataId: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.id,
    objectMetadataUniversalIdentifier:
      FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
    formula,
  });
  const allGadgetFlatFieldMetadatas = [
    ...gadgetFlatFieldMetadatas,
    readerEmailFlatFieldMetadata,
  ];
  const gadgetFlatObjectMetadata = {
    ...FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
    fieldIds: allGadgetFlatFieldMetadatas.map(({ id }) => id),
    fieldUniversalIdentifiers: allGadgetFlatFieldMetadatas.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  };

  return buildFormulaComputedColumnShapes({
    flatObjectMetadata: gadgetFlatObjectMetadata,
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [
        gadgetFlatObjectMetadata,
        WORKSPACE_MEMBER_FLAT_OBJECT_METADATA,
      ],
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [
        WORKSPACE_MEMBER_EMAIL_FLAT_FIELD_METADATA,
        ...allGadgetFlatFieldMetadatas,
      ],
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    schemaName: 'workspace',
  });
};

describe('buildFormulaComputedColumnShapes', () => {
  it('should compute a formula over the record from its stored columns', () => {
    const { computedColumnShapes } = buildGadgetShapes();

    expect(
      computedColumnShapes.find(({ columnName }) => columnName === 'total'),
    ).toEqual({
      columnName: 'total',
      sqlType: 'float',
      expression: expect.stringContaining(
        '(COALESCE("record"."price"::numeric, 0) * COALESCE("record"."quantity"::numeric, 0))',
      ),
      dependencies: [
        { alias: 'record', fieldMetadataId: 'gadget-price' },
        { alias: 'record', fieldMetadataId: 'gadget-quantity' },
      ],
    });
  });

  it('should read a lookup through one alias per relation and depend on the relation and the target field', () => {
    const { computedColumnShapes, computedLookupShapes } = buildGadgetShapes();

    expect(computedLookupShapes).toEqual([
      {
        alias: 'lookup0',
        targetObjectMetadataId: FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.id,
        recordIdExpression: '"record"."supplierId"',
      },
    ]);
    expect(
      computedColumnShapes.find(
        ({ columnName }) => columnName === 'supplierLabel',
      ),
    ).toEqual({
      columnName: 'supplierLabel',
      sqlType: 'text',
      expression: `(((COALESCE("lookup0"."name", '') || ' ('::text) || COALESCE("lookup0"."revenueCurrencyCode", '')) || ')'::text)`,
      dependencies: [
        { alias: 'record', fieldMetadataId: 'gadget-supplier' },
        { alias: 'lookup0', fieldMetadataId: 'supplier-name' },
        { alias: 'lookup0', fieldMetadataId: 'supplier-revenue' },
      ],
    });
  });

  it('should read the current workspace member through a lookup on the id each statement binds', () => {
    expect(
      buildShapesReadingCurrentWorkspaceMember({
        formula: READER_EMAIL_FORMULA,
      }),
    ).toMatchObject(READER_EMAIL_SHAPES);
  });

  it('should keep a saved formula reading the current workspace member when a field takes its name', () => {
    expect(
      buildShapesReadingCurrentWorkspaceMember({
        formula: READER_EMAIL_FORMULA,
        gadgetFlatFieldMetadatas: [
          getFlatFieldMetadataMock({
            id: 'gadget-current-workspace-member',
            universalIdentifier: 'gadget-current-workspace-member-uid',
            name: 'currentWorkspaceMember',
            type: FieldMetadataType.TEXT,
            objectMetadataId: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.id,
            objectMetadataUniversalIdentifier:
              FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
          }),
        ],
      }),
    ).toMatchObject(READER_EMAIL_SHAPES);
  });

  it('should join each relation to a workspace member on its own record', () => {
    const ownerRelationSettings = {
      relationType: RelationType.MANY_TO_ONE,
      onDelete: RelationOnDeleteAction.SET_NULL,
      joinColumnName: 'ownerId',
    };

    expect(
      buildShapesReadingCurrentWorkspaceMember({
        formula: {
          expression: 'owner.userEmail || $currentWorkspaceMember.userEmail',
        },
        gadgetFlatFieldMetadatas: [
          getFlatFieldMetadataMock({
            id: 'gadget-owner',
            universalIdentifier: 'gadget-owner-uid',
            name: 'owner',
            type: FieldMetadataType.RELATION,
            objectMetadataId: FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.id,
            objectMetadataUniversalIdentifier:
              FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
            relationTargetObjectMetadataId:
              WORKSPACE_MEMBER_FLAT_OBJECT_METADATA.id,
            relationTargetObjectMetadataUniversalIdentifier:
              WORKSPACE_MEMBER_FLAT_OBJECT_METADATA.universalIdentifier,
            settings: ownerRelationSettings,
            universalSettings: ownerRelationSettings,
          }),
        ],
      }),
    ).toMatchObject({
      computedLookupShapes: [
        {
          alias: 'lookup0',
          targetObjectMetadataId: WORKSPACE_MEMBER_FLAT_OBJECT_METADATA.id,
          recordIdExpression: '"record"."ownerId"',
        },
        {
          alias: 'lookup1',
          targetObjectMetadataId: WORKSPACE_MEMBER_FLAT_OBJECT_METADATA.id,
          recordIdExpression: ':computedColumnCurrentWorkspaceMemberId::uuid',
        },
      ],
      computedColumnShapes: [
        {
          expression: `(COALESCE("lookup0"."userEmail", '') || COALESCE("lookup1"."userEmail", ''))`,
          dependencies: [
            { alias: 'record', fieldMetadataId: 'gadget-owner' },
            {
              alias: 'lookup0',
              fieldMetadataId: 'workspace-member-user-email',
            },
            {
              alias: 'lookup1',
              fieldMetadataId: 'workspace-member-user-email',
            },
          ],
        },
      ],
    });
  });

  it('should compute one column per stored column of a currency formula', () => {
    const { computedColumnShapes } = buildGadgetShapes();

    expect(
      computedColumnShapes
        .filter(({ columnName }) => columnName.startsWith('commission'))
        .map(({ columnName, sqlType }) => ({ columnName, sqlType })),
    ).toEqual([
      { columnName: 'commissionAmountMicros', sqlType: 'numeric' },
      { columnName: 'commissionCurrencyCode', sqlType: 'text' },
    ]);
  });

  it('should leave a formula that no longer compiles without expression', () => {
    const { computedColumnShapes } = buildGadgetShapes();

    expect(
      computedColumnShapes.find(({ columnName }) => columnName === 'broken'),
    ).toEqual({
      columnName: 'broken',
      sqlType: 'float',
      expression: undefined,
      dependencies: [],
    });
  });

  it('should leave stored formulas to their column and not let a formula read a query-time formula', () => {
    const { computedColumnShapes, computedLookupShapes } =
      buildFormulaComputedColumnShapes({
        flatObjectMetadata: FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
        flatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
        flatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        schemaName: 'workspace',
      });

    expect(computedLookupShapes).toEqual([]);
    expect(computedColumnShapes.map(({ columnName }) => columnName)).toEqual([
      'shout',
    ]);
  });

  it('should compute a stored formula reading another one of the same record in a later pass', () => {
    const doubledCountFlatFieldMetadata = getFlatFieldMetadataMock({
      id: 'supplier-doubled-count',
      universalIdentifier: 'supplier-doubled-count-uid',
      name: 'doubledCount',
      type: FieldMetadataType.NUMBER,
      objectMetadataId: FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.id,
      objectMetadataUniversalIdentifier:
        FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
      formula: {
        tree: {
          type: 'ARITHMETIC',
          operator: 'MULTIPLY',
          left: {
            type: 'FIELD',
            fieldUniversalIdentifier: 'supplier-gadget-count-uid',
          },
          right: { type: 'LITERAL', value: 2 },
        },
        evaluation: 'STORED',
      },
    });
    const supplierFlatObjectMetadata = {
      ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
      fieldIds: [
        ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldIds,
        doubledCountFlatFieldMetadata.id,
      ],
      fieldUniversalIdentifiers: [
        ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldUniversalIdentifiers,
        doubledCountFlatFieldMetadata.universalIdentifier,
      ],
    };
    const { storedComputedColumnPasses } = buildFormulaComputedColumnShapes({
      flatObjectMetadata: supplierFlatObjectMetadata,
      flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: [
          supplierFlatObjectMetadata,
          FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
        ],
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
      flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: [doubledCountFlatFieldMetadata],
        flatEntityMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
      }),
      schemaName: 'workspace',
    });

    expect(
      storedComputedColumnPasses.map(({ computedColumnShapes }) =>
        computedColumnShapes.map(({ columnName }) => columnName),
      ),
    ).toEqual([['gadgetCount', 'stockValue'], ['doubledCount']]);
  });
  it('should give the formulas computed on write their own passes, apart from the background ones', () => {
    const buildSupplierWriteTimeFormula = ({
      name,
      readFieldUniversalIdentifier,
    }: {
      name: string;
      readFieldUniversalIdentifier: string;
    }) =>
      getFlatFieldMetadataMock({
        id: `supplier-${name}`,
        universalIdentifier: `supplier-${name}-uid`,
        name,
        type: FieldMetadataType.TEXT,
        objectMetadataId: FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.id,
        objectMetadataUniversalIdentifier:
          FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.universalIdentifier,
        formula: {
          tree: {
            type: 'FIELD',
            fieldUniversalIdentifier: readFieldUniversalIdentifier,
          },
          evaluation: 'WRITE_TIME',
        },
      });
    const writeTimeFlatFieldMetadatas = [
      buildSupplierWriteTimeFormula({
        name: 'nickname',
        readFieldUniversalIdentifier: 'supplier-label-uid',
      }),
      buildSupplierWriteTimeFormula({
        name: 'label',
        readFieldUniversalIdentifier: 'supplier-name-uid',
      }),
    ];
    const supplierFlatObjectMetadata = {
      ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK,
      fieldIds: [
        ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldIds,
        ...writeTimeFlatFieldMetadatas.map(({ id }) => id),
      ],
      fieldUniversalIdentifiers: [
        ...FORMULA_SUPPLIER_FLAT_OBJECT_METADATA_MOCK.fieldUniversalIdentifiers,
        ...writeTimeFlatFieldMetadatas.map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ],
    };
    const {
      computedColumnShapes,
      storedComputedColumnPasses,
      writeTimeComputedColumnPasses,
    } = buildFormulaComputedColumnShapes({
      flatObjectMetadata: supplierFlatObjectMetadata,
      flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: [
          supplierFlatObjectMetadata,
          FORMULA_GADGET_FLAT_OBJECT_METADATA_MOCK,
        ],
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
      flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
        flatEntities: writeTimeFlatFieldMetadatas,
        flatEntityMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
      }),
      schemaName: 'workspace',
    });
    const toColumnNames = (
      passes: { computedColumnShapes: { columnName: string }[] }[],
    ) =>
      passes.map((pass) =>
        pass.computedColumnShapes.map(({ columnName }) => columnName),
      );

    expect(toColumnNames(writeTimeComputedColumnPasses)).toEqual([
      ['label'],
      ['nickname'],
    ]);
    expect(toColumnNames(storedComputedColumnPasses)).toEqual([
      ['gadgetCount', 'stockValue', 'label'],
      ['nickname'],
    ]);
    expect(computedColumnShapes.map(({ columnName }) => columnName)).toEqual([
      'shout',
    ]);
  });
});
