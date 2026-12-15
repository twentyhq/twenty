import { FieldMetadataType, OrderByDirection } from 'twenty-shared/types';

import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { CommonQueryOrderFieldParser } from 'src/engine/api/common/common-query-parsers/common-query-order/common-query-order.parser';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

describe('CommonQueryOrderFieldParser', () => {
  const workspaceId = 'workspace-id';
  const objectMetadataId = 'object-id';

  const createMockField = (
    overrides: Partial<FlatFieldMetadata> & {
      id: string;
      name: string;
      type: FieldMetadataType;
    },
  ): FlatFieldMetadata =>
    ({
      workspaceId,
      objectMetadataId,
      isNullable: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      universalIdentifier: overrides.id,
      label: overrides.name,
      ...overrides,
    }) as FlatFieldMetadata;

  const closeDateField = createMockField({
    id: 'closedate-id',
    type: FieldMetadataType.DATE_TIME,
    name: 'closeDate',
  });

  const stageField = createMockField({
    id: 'stage-id',
    type: FieldMetadataType.TEXT,
    name: 'stage',
  });

  const priorityField = createMockField({
    id: 'priority-id',
    type: FieldMetadataType.SELECT,
    name: 'priority',
  });

  const fullNameField = createMockField({
    id: 'fullname-id',
    type: FieldMetadataType.FULL_NAME,
    name: 'fullName',
  });

  const companyField = createMockField({
    id: 'company-id',
    type: FieldMetadataType.RELATION,
    name: 'company',
    relationTargetObjectMetadataId: 'company-object-id',
    settings: {
      relationType: 'MANY_TO_ONE',
      joinColumnName: 'companyId',
      // oxlint-disable-next-line typescript/no-explicit-any
    } as any,
  });

  const companyNameField = createMockField({
    id: 'company-name-id',
    type: FieldMetadataType.TEXT,
    name: 'name',
    objectMetadataId: 'company-object-id',
  });

  const companyContactNameField = createMockField({
    id: 'company-contactname-id',
    type: FieldMetadataType.FULL_NAME,
    name: 'contactName',
    objectMetadataId: 'company-object-id',
  });

  const rootFields = [
    closeDateField,
    stageField,
    priorityField,
    fullNameField,
    companyField,
  ];
  const fields = [...rootFields, companyNameField, companyContactNameField];

  const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> = {
    byUniversalIdentifier: Object.fromEntries(
      fields.map((field) => [field.universalIdentifier, field]),
    ),
    universalIdentifierById: Object.fromEntries(
      fields.map((field) => [field.id, field.universalIdentifier]),
    ),
    universalIdentifiersByApplicationId: {},
  };

  const flatObjectMetadata = getFlatObjectMetadataMock({
    id: objectMetadataId,
    universalIdentifier: objectMetadataId,
    workspaceId,
    nameSingular: 'opportunity',
    fieldIds: rootFields.map((field) => field.id),
  });

  const companyObjectMetadata = getFlatObjectMetadataMock({
    id: 'company-object-id',
    universalIdentifier: 'company-object-id',
    workspaceId,
    nameSingular: 'company',
    fieldIds: ['company-name-id', 'company-contactname-id'],
  });

  const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> = {
    byUniversalIdentifier: {
      [objectMetadataId]: flatObjectMetadata,
      'company-object-id': companyObjectMetadata,
    },
    universalIdentifierById: {
      [objectMetadataId]: objectMetadataId,
      'company-object-id': 'company-object-id',
    },
    universalIdentifiersByApplicationId: {},
  };

  const parser = new CommonQueryOrderFieldParser({
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

  it('should compile scalar, composite and relation leaves to their columns', () => {
    const result = parser.parse({
      orderBy: [
        { closeDate: OrderByDirection.DescNullsLast },
        { fullName: { firstName: OrderByDirection.AscNullsLast } },
        { company: { name: OrderByDirection.AscNullsLast } },
        // oxlint-disable-next-line typescript/no-explicit-any
      ] as any,
      objectNameSingular: 'opportunity',
    });

    expect(result.orderBy).toEqual({
      'opportunity.closeDate': {
        order: 'DESC',
        nulls: 'NULLS LAST',
        useLower: false,
      },
      'opportunity.fullNameFirstName': {
        order: 'ASC',
        nulls: 'NULLS LAST',
        useLower: true,
      },
      'company.name': {
        order: 'ASC',
        nulls: 'NULLS LAST',
        useLower: true,
      },
    });
    expect(result.relationJoins).toEqual([{ joinAlias: 'company' }]);
  });

  it('should compile a composite target field of a relation onto the join alias', () => {
    const result = parser.parse({
      orderBy: [
        {
          company: {
            contactName: { firstName: OrderByDirection.AscNullsLast },
          },
        },
        {
          company: { contactName: { lastName: OrderByDirection.AscNullsLast } },
        },
        // oxlint-disable-next-line typescript/no-explicit-any
      ] as any,
      objectNameSingular: 'opportunity',
    });

    expect(Object.keys(result.orderBy)).toEqual([
      'company.contactNameFirstName',
      'company.contactNameLastName',
    ]);
    // Two leaves through the same relation share one join
    expect(result.relationJoins).toEqual([{ joinAlias: 'company' }]);
  });

  it('should treat a join column access as a scalar of the root object', () => {
    const result = parser.parse({
      orderBy: [{ companyId: OrderByDirection.AscNullsFirst }],
      objectNameSingular: 'opportunity',
    });

    expect(result.orderBy).toEqual({
      'opportunity.companyId': {
        order: 'ASC',
        nulls: 'NULLS FIRST',
        useLower: false,
      },
    });
    expect(result.relationJoins).toEqual([]);
  });

  it('should reverse direction and NULLS placement for backward pagination', () => {
    const result = parser.parse({
      orderBy: [{ stage: OrderByDirection.AscNullsLast }],
      objectNameSingular: 'opportunity',
      isForwardPagination: false,
    });

    expect(result.orderBy['opportunity.stage']).toMatchObject({
      order: 'DESC',
      nulls: 'NULLS FIRST',
    });
  });

  it('should order select fields natively so they follow option position, like cursors', () => {
    const commonQueryParser = new CommonQueryParser({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const { orderByRawSQL } = commonQueryParser.getOrderByRawSQL({
      orderBy: [
        { priority: OrderByDirection.AscNullsFirst },
        { stage: OrderByDirection.AscNullsFirst },
      ],
      objectNameSingular: 'opportunity',
    });

    expect(orderByRawSQL).toBe(
      'ORDER BY "opportunity"."priority" ASC NULLS FIRST, LOWER("opportunity"."stage") ASC NULLS FIRST',
    );
  });

  it('should keep the first direction when the same field is ordered twice', () => {
    const result = parser.parse({
      orderBy: [
        { stage: OrderByDirection.AscNullsLast },
        { stage: OrderByDirection.DescNullsFirst },
      ],
      objectNameSingular: 'opportunity',
    });

    expect(result.orderBy['opportunity.stage']).toMatchObject({
      order: 'ASC',
      nulls: 'NULLS LAST',
    });
  });

  it('should reject ordering by a field the role cannot read', () => {
    expect(() =>
      parser.parse({
        orderBy: [{ stage: OrderByDirection.AscNullsLast }],
        objectNameSingular: 'opportunity',
        recordReadRestrictions: {
          unreadableObjectMetadataIds: new Set(),
          unreadableFieldMetadataIds: new Set(['stage-id']),
        },
      }),
    ).toThrow('does not have permission');
  });

  it('should reject unknown fields', () => {
    expect(() =>
      parser.parse({
        orderBy: [{ unknownField: OrderByDirection.AscNullsLast }],
        objectNameSingular: 'opportunity',
      }),
    ).toThrow('does not exist or is not sortable');
  });
});
