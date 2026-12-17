import { renderHook } from '@testing-library/react';
import {
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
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
jest.mock('@/ui/input/components/internal/date/hooks/useUserTimezone', () => ({
  useUserTimezone: jest.fn(),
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

describe('useBuildRecordInputFromRLSPredicates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAtomStateValue as jest.Mock).mockReturnValue({
      id: CURRENT_WORKSPACE_MEMBER_ID,
    });
    (useUserTimezone as jest.Mock).mockReturnValue({ userTimezone: 'UTC' });
    (useFindOneRecord as jest.Mock).mockReturnValue({
      record: { id: CURRENT_WORKSPACE_MEMBER_ID },
    });
    (useObjectMetadataItem as jest.Mock).mockReturnValue({
      objectMetadataItem: workspaceMemberObjectMetadataItem,
    });
  });

  it('should default a field compared with a member field to the member value', () => {
    mockCreateRuleWith([ownerPredicate]);

    const { result } = renderHook(() =>
      useBuildRecordInputFromRLSPredicates({
        objectMetadataItem: companyObjectMetadataItem,
      }),
    );

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
    expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it('only queries referenced member fields and preserves other defaults while loading', () => {
    mockCreateRuleWith([ownerPredicate, timeZonePredicate]);
    (useFindOneRecord as jest.Mock).mockReturnValue({ loading: true });

    const { result } = renderHook(() =>
      useBuildRecordInputFromRLSPredicates({
        objectMetadataItem: companyObjectMetadataItem,
      }),
    );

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

  it('skips the member query and prefill for a late junction target', () => {
    mockCreateRuleWith([ownerPredicate, timeZonePredicate]);

    const { result } = renderHook(() => useBuildRecordInputFromRLSPredicates());

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
    expect(
      result.current.buildRecordInputFromRLSPredicates({
        objectMetadataItem: companyObjectMetadataItem,
      }),
    ).toEqual({});
  });

  it('should not default a field compared with a value reached through a member relation', () => {
    mockCreateRuleWith([ownerPredicate, ownedCompaniesPredicate]);

    const { result } = renderHook(() =>
      useBuildRecordInputFromRLSPredicates({
        objectMetadataItem: companyObjectMetadataItem,
      }),
    );

    expect(result.current.buildRecordInputFromRLSPredicates()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });
});
