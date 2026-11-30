import { getConditionalAvailabilityRecordFilterFields } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityRecordFilterFields';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { FieldMetadataType } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { IconUser } from 'twenty-ui/icon';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');
const opportunityObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('opportunity');
const workspaceMemberObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('workspaceMember');

const objectMetadataItems = [
  companyObjectMetadataItem,
  opportunityObjectMetadataItem,
  workspaceMemberObjectMetadataItem,
];

const getFieldUniversalIdentifierOrThrow = ({
  objectMetadataItem,
  name,
}: {
  objectMetadataItem: Pick<typeof companyObjectMetadataItem, 'fields'>;
  name: string;
}) => {
  const fieldMetadataItem = objectMetadataItem.fields.find(
    (candidate) => candidate.name === name,
  );

  assertIsDefinedOrThrow(fieldMetadataItem);

  return fieldMetadataItem.universalIdentifier ?? fieldMetadataItem.id;
};

describe('getConditionalAvailabilityRecordFilterFields', () => {
  it('should offer a select field with its options', () => {
    const stageFieldUniversalIdentifier = getFieldUniversalIdentifierOrThrow({
      objectMetadataItem: opportunityObjectMetadataItem,
      name: 'stage',
    });

    const stageFilterField = getConditionalAvailabilityRecordFilterFields({
      objectMetadataId: opportunityObjectMetadataItem.id,
      objectMetadataItems,
      workspaceMembers: [],
      getIcon: () => IconUser,
    }).find(
      ({ field }) =>
        field?.fieldUniversalIdentifier === stageFieldUniversalIdentifier,
    );

    assertIsDefinedOrThrow(stageFilterField);

    expect(stageFilterField).toMatchObject({
      key: 'currentRecord',
      field: {
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier: stageFieldUniversalIdentifier,
      },
      objectLabelSingular: opportunityObjectMetadataItem.labelSingular,
      label: 'Stage',
      operators: ['is', 'isNot', 'isAnyOf', 'isNoneOf'],
    });
    expect(stageFilterField.options.map(({ value }) => value)).toContain('NEW');
  });

  it('should offer a relation to a workspace member with "Me" first, read through the relation', () => {
    const accountOwnerFieldUniversalIdentifier =
      getFieldUniversalIdentifierOrThrow({
        objectMetadataItem: companyObjectMetadataItem,
        name: 'accountOwner',
      });

    const accountOwnerFilterField =
      getConditionalAvailabilityRecordFilterFields({
        objectMetadataId: companyObjectMetadataItem.id,
        objectMetadataItems,
        workspaceMembers: [
          {
            id: 'workspace-member-1',
            name: { firstName: 'Jane', lastName: 'Doe' },
            avatarUrl: null,
          },
        ],
        getIcon: () => IconUser,
      }).find(
        ({ field }) =>
          field?.relationFieldUniversalIdentifier ===
          accountOwnerFieldUniversalIdentifier,
      );

    assertIsDefinedOrThrow(accountOwnerFilterField);

    expect(accountOwnerFilterField).toMatchObject({
      key: 'currentRecord',
      field: {
        type: 'FIELD',
        record: 'currentRecord',
        relationFieldUniversalIdentifier: accountOwnerFieldUniversalIdentifier,
        fieldUniversalIdentifier: getFieldUniversalIdentifierOrThrow({
          objectMetadataItem: workspaceMemberObjectMetadataItem,
          name: 'id',
        }),
      },
      objectLabelSingular: companyObjectMetadataItem.labelSingular,
      operators: ['is', 'isNot', 'isAnyOf', 'isNoneOf'],
    });
    expect(
      accountOwnerFilterField.options.map(({ value, label }) => ({
        value,
        label,
      })),
    ).toEqual([
      { value: CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID, label: 'Me' },
      { value: 'workspace-member-1', label: 'Jane Doe' },
    ]);
  });

  it.each([
    {
      name: 'name',
      fieldType: FieldMetadataType.TEXT,
      operators: ['is', 'isNot'],
    },
    {
      name: 'employees',
      fieldType: FieldMetadataType.NUMBER,
      operators: ['is', 'isNot', 'greaterThanOrEqual', 'lessThanOrEqual'],
    },
    {
      name: 'idealCustomerProfile',
      fieldType: FieldMetadataType.BOOLEAN,
      operators: ['is'],
    },
  ])(
    'should offer the $name field with the operators of its type',
    ({ name, fieldType, operators }) => {
      const fieldUniversalIdentifier = getFieldUniversalIdentifierOrThrow({
        objectMetadataItem: companyObjectMetadataItem,
        name,
      });

      expect(
        getConditionalAvailabilityRecordFilterFields({
          objectMetadataId: companyObjectMetadataItem.id,
          objectMetadataItems,
          workspaceMembers: [],
          getIcon: () => IconUser,
        }),
      ).toContainEqual(
        expect.objectContaining({
          field: {
            type: 'FIELD',
            record: 'currentRecord',
            fieldUniversalIdentifier,
          },
          fieldType,
          operators,
        }),
      );
    },
  );

  it('should read the amount of a currency field', () => {
    const fieldUniversalIdentifier = getFieldUniversalIdentifierOrThrow({
      objectMetadataItem: companyObjectMetadataItem,
      name: 'annualRecurringRevenue',
    });

    expect(
      getConditionalAvailabilityRecordFilterFields({
        objectMetadataId: companyObjectMetadataItem.id,
        objectMetadataItems,
        workspaceMembers: [],
        getIcon: () => IconUser,
      }),
    ).toContainEqual(
      expect.objectContaining({
        field: {
          type: 'FIELD',
          record: 'currentRecord',
          fieldUniversalIdentifier,
          subFieldName: 'amountMicros',
        },
        fieldType: FieldMetadataType.CURRENCY,
        operators: ['greaterThanOrEqual', 'lessThanOrEqual', 'is', 'isNot'],
      }),
    );
  });

  it.each(['address', 'createdAt'])('should not offer the %s field', (name) => {
    const fieldUniversalIdentifiers =
      getConditionalAvailabilityRecordFilterFields({
        objectMetadataId: companyObjectMetadataItem.id,
        objectMetadataItems,
        workspaceMembers: [],
        getIcon: () => IconUser,
      }).map(({ field }) => field?.fieldUniversalIdentifier);

    expect(fieldUniversalIdentifiers).not.toContain(
      getFieldUniversalIdentifierOrThrow({
        objectMetadataItem: companyObjectMetadataItem,
        name,
      }),
    );
  });

  it('should offer no field when the page layout has no object', () => {
    expect(
      getConditionalAvailabilityRecordFilterFields({
        objectMetadataId: null,
        objectMetadataItems,
        workspaceMembers: [],
        getIcon: () => IconUser,
      }),
    ).toEqual([]);
  });
});
