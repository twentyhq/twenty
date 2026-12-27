import { renderHook } from '@testing-library/react';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import {
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: jest.fn(),
}));
jest.mock('@/object-record/hooks/useFindOneRecord', () => ({
  useFindOneRecord: jest.fn(),
}));
jest.mock('@/object-record/hooks/useObjectPermissions', () => ({
  useObjectPermissions: jest.fn(),
}));
jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: jest.fn(),
}));

const CURRENT_WORKSPACE_MEMBER_ID = 'current-workspace-member-id';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');
const workspaceMemberObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('workspaceMember');

const getFieldId = (
  objectMetadataItem: typeof companyObjectMetadataItem,
  fieldName: string,
) => getMockFieldMetadataItemOrThrow({ objectMetadataItem, fieldName }).id;

const buildPredicate = (
  predicate: Pick<
    RowLevelPermissionPredicate,
    'id' | 'fieldMetadataId' | 'workspaceMemberFieldMetadataId'
  > &
    Partial<RowLevelPermissionPredicate>,
): RowLevelPermissionPredicate => ({
  universalIdentifier: predicate.id,
  objectMetadataId: companyObjectMetadataItem.id,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberSubFieldName: null,
  roleId: 'role-id',
  ...predicate,
});

const ownerPredicate = buildPredicate({
  id: 'owner-predicate',
  fieldMetadataId: getFieldId(companyObjectMetadataItem, 'accountOwner'),
  workspaceMemberFieldMetadataId: getFieldId(
    workspaceMemberObjectMetadataItem,
    'id',
  ),
});

const timeZonePredicate = buildPredicate({
  id: 'name-predicate',
  fieldMetadataId: getFieldId(companyObjectMetadataItem, 'name'),
  workspaceMemberFieldMetadataId: getFieldId(
    workspaceMemberObjectMetadataItem,
    'timeZone',
  ),
});

// The compared field (company id) lives on the related object, not on the member
const ownedCompaniesPredicate = buildPredicate({
  id: 'owned-companies-predicate',
  fieldMetadataId: getFieldId(companyObjectMetadataItem, 'id'),
  workspaceMemberFieldMetadataId: getFieldId(companyObjectMetadataItem, 'id'),
  workspaceMemberRelationFieldMetadataId: getFieldId(
    workspaceMemberObjectMetadataItem,
    'accountOwnerForCompanies',
  ),
});

const mockCreateRuleWith = (predicates: RowLevelPermissionPredicate[]) => {
  const companyPermissions: ObjectRecordsPermissions = {
    canCreateAllRecords: false,
    canReadAllRecords: true,
    canUpdateAllRecords: true,
    canSoftDeleteAllRecords: true,
    canDestroyAllRecords: true,
    unreadableFields: [],
    uneditableFields: [],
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

  (useObjectPermissions as jest.Mock).mockReturnValue({
    objectPermissionsByObjectMetadataId: {
      [companyObjectMetadataItem.id]: companyPermissions,
    },
  });
};

const renderPrefill = () =>
  renderHook(() =>
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem: companyObjectMetadataItem,
    }),
  );

describe('useBuildRecordInputFromRLSPredicates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAtomStateValue as jest.Mock).mockReturnValue({
      id: CURRENT_WORKSPACE_MEMBER_ID,
      timeZone: 'Europe/Paris',
    });
    jest.mocked(useFindOneRecord).mockImplementation(({ skip }) => ({
      record: undefined,
      error: undefined,
      loading: !skip,
      refetch: jest.fn(),
    }));
    (useObjectMetadataItem as jest.Mock).mockReturnValue({
      objectMetadataItem: workspaceMemberObjectMetadataItem,
    });
  });

  it('prefills the current member ID without fetching the member', () => {
    mockCreateRuleWith([ownerPredicate]);

    const { result } = renderPrefill();

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
    expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it('only queries referenced member fields and preserves other defaults while loading', () => {
    mockCreateRuleWith([ownerPredicate, timeZonePredicate]);

    const { result } = renderPrefill();

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        recordGqlFields: { id: true, timeZone: true },
        skip: false,
      }),
    );
    expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it.each([
    {
      id: CURRENT_WORKSPACE_MEMBER_ID,
      timeZone: 'UTC',
      expected: { name: 'UTC' },
    },
    { id: 'other', timeZone: 'UTC', expected: {} },
    {
      id: CURRENT_WORKSPACE_MEMBER_ID,
      timeZone: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      expected: {},
    },
  ])(
    'prefills only a readable value for the current member ($id, $timeZone)',
    ({ id, timeZone, expected }) => {
      mockCreateRuleWith([ownerPredicate, timeZonePredicate]);
      jest.mocked(useFindOneRecord).mockReturnValue({
        record: { id, __typename: 'WorkspaceMember', timeZone },
        loading: false,
        error: undefined,
        refetch: jest.fn(),
      });

      const { result } = renderPrefill();

      expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
        accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
        ...expected,
      });
    },
  );

  it('should not default a field compared with a value reached through a member relation', () => {
    mockCreateRuleWith([ownerPredicate, ownedCompaniesPredicate]);

    const { result } = renderPrefill();

    expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });
});
