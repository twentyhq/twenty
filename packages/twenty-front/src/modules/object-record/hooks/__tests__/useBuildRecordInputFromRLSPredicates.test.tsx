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

const getField = (objectMetadataItem: typeof company, fieldName: string) =>
  getMockFieldMetadataItemOrThrow({ objectMetadataItem, fieldName });

const ownerPredicate: RowLevelPermissionPredicate = {
  id: 'owner',
  objectMetadataId: company.id,
  fieldMetadataId: getField(company, 'accountOwner').id,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: getField(workspaceMember, 'id').id,
  workspaceMemberSubFieldName: null,
  roleId: 'role-id',
};

const namePredicate = {
  ...ownerPredicate,
  id: 'name',
  fieldMetadataId: getField(company, 'name').id,
  workspaceMemberFieldMetadataId: null,
  value: 'Acme',
};

const regions = {
  ...getField(workspaceMember, 'timeZone'),
  id: 'regions-field',
  name: 'regions',
  type: FieldMetadataType.ARRAY,
};

const memberPredicate = {
  ...namePredicate,
  value: null,
  workspaceMemberFieldMetadataId: getField(workspaceMember, 'timeZone').id,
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
  const accountOwnerId = mockedWorkspaceMemberData.id;
  const collectionId = getField(workspaceMember, 'accountOwnerForCompanies').id;
  const me = {
    ...ownerPredicate,
    workspaceMemberFieldMetadataId: null,
    value: { selectedRecordIds: [], isCurrentWorkspaceMemberSelected: true },
  };

  it.each([
    { reason: 'unrestricted', predicates: [], expected: {} },
    {
      reason: 'current member and static value',
      predicates: [ownerPredicate, namePredicate],
      expected: { accountOwnerId, name: 'Acme' },
    },
    {
      reason: 'Me relation filter',
      predicates: [me],
      expected: { accountOwnerId },
    },
    {
      reason: 'unreadable member field',
      predicates: [memberPredicate],
      readableFields: [],
      expected: {},
    },
    {
      reason: 'traversals, collections and exclusions',
      predicates: [
        {
          ...memberPredicate,
          workspaceMemberRelationFieldMetadataId: collectionId,
        },
        {
          ...memberPredicate,
          relationFieldMetadataId: getField(company, 'people').id,
        },
        { ...memberPredicate, workspaceMemberFieldMetadataId: collectionId },
        {
          ...memberPredicate,
          operand: RowLevelPermissionPredicateOperand.IS_NOT,
        },
      ],
      expected: {},
    },
  ])('skips the member query for $reason', ({ expected, ...input }) => {
    expect(buildDefaults(input)).toEqual(expected);
    expect(useFindOneRecord).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it('queries only the referenced fields, using the foreign key for a relation', () => {
    const name = getField(workspaceMember, 'name');
    const manager = {
      ...getField(company, 'accountOwner'),
      id: 'manager-field',
      name: 'manager',
    };
    const defaults = buildDefaults({
      predicates: [
        { ...ownerPredicate, workspaceMemberFieldMetadataId: manager.id },
        {
          ...memberPredicate,
          workspaceMemberFieldMetadataId: name.id,
          workspaceMemberSubFieldName: 'firstName',
        },
      ],
      readableFields: [...workspaceMember.readableFields, manager],
      record: { name: { firstName: 'Alex' }, managerId: 'manager-id' },
    });

    expect(useFindOneRecord).toHaveBeenLastCalledWith({
      objectNameSingular: 'workspaceMember',
      objectRecordId: accountOwnerId,
      recordGqlFields: { id: true, name: true, managerId: true },
      skip: false,
    });
    expect(defaults).toEqual({ name: 'Alex', accountOwnerId: 'manager-id' });
  });

  it('keeps static defaults without a current member', () => {
    expect(
      buildDefaults({
        predicates: [ownerPredicate, namePredicate],
        member: null,
      }),
    ).toEqual({ name: 'Acme' });
  });

  it.each([
    { value: ['Paris'], expected: { accountOwnerId, name: 'Paris' } },
    { value: ['Paris', 'Berlin'], expected: { accountOwnerId } },
    {
      value: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      expected: { accountOwnerId },
    },
    { value: undefined, expected: { accountOwnerId } },
  ])(
    'uses only a single readable member value from $value',
    ({ value, expected }) => {
      expect(
        buildDefaults({
          predicates: [
            ownerPredicate,
            { ...memberPredicate, workspaceMemberFieldMetadataId: regions.id },
          ],
          readableFields: [getField(workspaceMember, 'id'), regions],
          record: { regions: value },
        }),
      ).toEqual(expected);
    },
  );
});
