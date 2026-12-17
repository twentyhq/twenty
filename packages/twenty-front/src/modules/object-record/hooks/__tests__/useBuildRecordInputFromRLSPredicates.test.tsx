import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import {
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: jest.fn(),
}));
jest.mock('@/object-record/hooks/useFindOneRecord', () => ({
  useFindOneRecord: jest.fn(),
}));

const company = getMockObjectMetadataItemOrThrow('company');
const workspaceMember = getMockObjectMetadataItemOrThrow('workspaceMember');

const getFieldId = (objectMetadataItem: typeof company, fieldName: string) =>
  getMockFieldMetadataItemOrThrow({ objectMetadataItem, fieldName }).id;

const ownerPredicate: RowLevelPermissionPredicate = {
  id: 'owner',
  objectMetadataId: company.id,
  fieldMetadataId: getFieldId(company, 'accountOwner'),
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: getFieldId(workspaceMember, 'id'),
  workspaceMemberSubFieldName: null,
  roleId: 'role-id',
};

const namePredicate = {
  ...ownerPredicate,
  id: 'name',
  fieldMetadataId: getFieldId(company, 'name'),
  workspaceMemberFieldMetadataId: null,
  value: 'Acme',
};

const timeZonePredicate = {
  ...namePredicate,
  value: null,
  workspaceMemberFieldMetadataId: getFieldId(workspaceMember, 'timeZone'),
};

const buildDefaults = ({
  predicates,
  member = mockedWorkspaceMemberData,
  record,
  readableFields = workspaceMember.readableFields,
}: {
  predicates: RowLevelPermissionPredicate[];
  member?: typeof mockedWorkspaceMemberData | null;
  record?: Record<string, unknown>;
  readableFields?: typeof workspaceMember.readableFields;
}) => {
  const store = createStore();
  store.set(currentWorkspaceMemberState.atom, member);

  jest.mocked(useObjectMetadataItem).mockReturnValue({
    objectMetadataItem: { ...workspaceMember, readableFields },
  });
  jest.mocked(useFindOneRecord).mockReturnValue({
    record: record && {
      id: mockedWorkspaceMemberData.id,
      __typename: 'WorkspaceMember',
      ...record,
    },
    loading: false,
    error: undefined,
    refetch: jest.fn(),
  });

  const objectPermissions = {
    ...getDefaultObjectPermissions(),
    canCreateAllRecords: predicates.length === 0,
    rowLevelRecordsPermissions: [
      {
        ruleId: 'create-rule',
        canCreateRecords: true,
        canReadRecords: true,
        canUpdateRecords: false,
        canSoftDeleteRecords: false,
        canDestroyRecords: false,
        predicates,
        predicateGroups: [],
        unreadableFields: [],
        uneditableFields: [],
      },
    ],
  };

  const { result } = renderHook(
    () =>
      useBuildRecordInputFromRLSPredicates({
        objectMetadataItem: company,
        objectPermissions,
      }),
    {
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
    },
  );

  return result.current.recordInput;
};

describe('useBuildRecordInputFromRLSPredicates', () => {
  it('skips the member query without a create restriction', () => {
    expect(buildDefaults({ predicates: [] })).toEqual({});
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it('prefills the current owner and static values without a query', () => {
    expect(
      buildDefaults({ predicates: [ownerPredicate, namePredicate] }),
    ).toEqual({
      accountOwnerId: mockedWorkspaceMemberData.id,
      name: 'Acme',
    });
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it('resolves the current member selected in a relation filter', () => {
    const predicate = {
      ...ownerPredicate,
      workspaceMemberFieldMetadataId: null,
      value: { selectedRecordIds: [], isCurrentWorkspaceMemberSelected: true },
    };
    expect(buildDefaults({ predicates: [predicate] })).toEqual({
      accountOwnerId: mockedWorkspaceMemberData.id,
    });
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it('keeps static defaults when no member is available', () => {
    expect(
      buildDefaults({
        predicates: [ownerPredicate, namePredicate],
        member: null,
      }),
    ).toEqual({
      name: 'Acme',
    });
  });

  it('selects only the referenced member field and reads its subfield', () => {
    const firstName = {
      ...namePredicate,
      value: null,
      workspaceMemberFieldMetadataId: getFieldId(workspaceMember, 'name'),
      workspaceMemberSubFieldName: 'firstName',
    };

    expect(
      buildDefaults({
        predicates: [ownerPredicate, firstName],
        record: { name: { firstName: 'Alex' } },
      }),
    ).toEqual({
      accountOwnerId: mockedWorkspaceMemberData.id,
      name: 'Alex',
    });
    expect(useFindOneRecord).toHaveBeenLastCalledWith({
      objectNameSingular: 'workspaceMember',
      objectRecordId: mockedWorkspaceMemberData.id,
      recordGqlFields: { id: true, name: true },
      skip: false,
    });
  });

  it('selects only the foreign key for a member relation', () => {
    const manager = {
      ...getMockFieldMetadataItemOrThrow({
        objectMetadataItem: company,
        fieldName: 'accountOwner',
      }),
      id: 'manager-field',
      name: 'manager',
    };

    expect(
      buildDefaults({
        predicates: [
          { ...ownerPredicate, workspaceMemberFieldMetadataId: manager.id },
        ],
        readableFields: [manager],
        record: { managerId: 'manager-id' },
      }),
    ).toEqual({ accountOwnerId: 'manager-id' });
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({
        recordGqlFields: { id: true, managerId: true },
        skip: false,
      }),
    );
  });

  it.each([
    { value: ['Paris'], expected: { name: 'Paris' } },
    { value: ['Paris', 'Berlin'], expected: {} },
    { value: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED, expected: {} },
  ])(
    'prefills only a single readable value from $value',
    ({ value, expected }) => {
      const regions = {
        ...getMockFieldMetadataItemOrThrow({
          objectMetadataItem: workspaceMember,
          fieldName: 'timeZone',
        }),
        id: 'regions-field',
        name: 'regions',
        type: FieldMetadataType.ARRAY,
      };
      expect(
        buildDefaults({
          predicates: [
            {
              ...timeZonePredicate,
              workspaceMemberFieldMetadataId: regions.id,
            },
          ],
          readableFields: [regions],
          record: { regions: value },
        }),
      ).toEqual(expected);
    },
  );

  it('does not request unreadable member fields or use profile values as a fallback', () => {
    expect(
      buildDefaults({ predicates: [timeZonePredicate], readableFields: [] }),
    ).toEqual({});
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it('keeps other defaults when a member field is missing from the response', () => {
    expect(
      buildDefaults({
        predicates: [timeZonePredicate, ownerPredicate],
        record: {},
      }),
    ).toEqual({
      accountOwnerId: mockedWorkspaceMemberData.id,
    });
  });

  it('skips traversals, collections and excluded values without a query', () => {
    const collectionId = getFieldId(
      workspaceMember,
      'accountOwnerForCompanies',
    );

    expect(
      buildDefaults({
        predicates: [
          {
            ...timeZonePredicate,
            workspaceMemberRelationFieldMetadataId: collectionId,
          },
          {
            ...timeZonePredicate,
            relationFieldMetadataId: getFieldId(company, 'people'),
          },
          {
            ...timeZonePredicate,
            workspaceMemberFieldMetadataId: collectionId,
          },
          {
            ...timeZonePredicate,
            operand: RowLevelPermissionPredicateOperand.IS_NOT,
          },
          {
            ...ownerPredicate,
            operand: RowLevelPermissionPredicateOperand.IS_NOT,
          },
        ],
      }),
    ).toEqual({});
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });
});
