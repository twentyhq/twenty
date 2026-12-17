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

const firstNamePredicate = buildPredicate({
  id: 'name-predicate',
  fieldMetadataId: getFieldId(companyObjectMetadataItem, 'name'),
  workspaceMemberFieldMetadataId: getFieldId(
    workspaceMemberObjectMetadataItem,
    'name',
  ),
  workspaceMemberSubFieldName: 'firstName',
});

const createPermissions = (predicates: RowLevelPermissionPredicate[]) => {
  const permissions: ObjectRecordsPermissions = {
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

  return permissions;
};

const mockCreateRuleWith = (predicates: RowLevelPermissionPredicate[]) => {
  (useObjectPermissions as jest.Mock).mockReturnValue({
    objectPermissionsByObjectMetadataId: {
      [companyObjectMetadataItem.id]: createPermissions(predicates),
    },
  });
};

const renderCompanyDefaults = () => {
  const { result } = renderHook(() =>
    useBuildRecordInputFromRLSPredicates({
      objectMetadataItem: companyObjectMetadataItem,
    }),
  );

  return result.current.buildRecordInputFromRLSPredicates();
};

describe('useBuildRecordInputFromRLSPredicates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAtomStateValue as jest.Mock).mockReturnValue({
      id: CURRENT_WORKSPACE_MEMBER_ID,
    });
    (useUserTimezone as jest.Mock).mockReturnValue({ userTimezone: 'UTC' });
    (useFindOneRecord as jest.Mock).mockReturnValue({});
    (useObjectMetadataItem as jest.Mock).mockReturnValue({
      objectMetadataItem: workspaceMemberObjectMetadataItem,
    });
  });

  it('prefills the current member ID without fetching the record', () => {
    mockCreateRuleWith([ownerPredicate]);

    const defaults = renderCompanyDefaults();

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
    expect(defaults).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it('should not default a field compared with a value reached through a member relation', () => {
    mockCreateRuleWith([ownerPredicate, ownedCompaniesPredicate]);

    expect(renderCompanyDefaults()).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it('skips the member query when the target has no create rule', () => {
    mockCreateRuleWith([firstNamePredicate]);
    const person = getMockObjectMetadataItemOrThrow('person');
    renderHook(() =>
      useBuildRecordInputFromRLSPredicates({ objectMetadataItem: person }),
    );
    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
  });

  it.each([
    { name: { firstName: 'Alex' }, expected: { name: 'Alex' } },
    { name: undefined, expected: {} },
    { name: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED, expected: {} },
  ])(
    'selects only the referenced fields and handles a member name of $name',
    ({ name, expected }) => {
      mockCreateRuleWith([ownerPredicate, firstNamePredicate]);
      (useFindOneRecord as jest.Mock).mockReturnValue({
        record:
          name === undefined
            ? undefined
            : { id: CURRENT_WORKSPACE_MEMBER_ID, name },
      });

      const defaults = renderCompanyDefaults();

      expect(useFindOneRecord).toHaveBeenCalledWith(
        expect.objectContaining({
          recordGqlFields: { id: true, name: true },
          skip: false,
        }),
      );
      expect(defaults).toEqual({
        accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
        ...expected,
      });
    },
  );

  it('skips unreadable member fields and keeps the remaining defaults', () => {
    mockCreateRuleWith([firstNamePredicate, ownerPredicate]);
    (useObjectMetadataItem as jest.Mock).mockReturnValue({
      objectMetadataItem: {
        ...workspaceMemberObjectMetadataItem,
        readableFields: workspaceMemberObjectMetadataItem.readableFields.filter(
          (field) => field.name !== 'name',
        ),
      },
    });

    const defaults = renderCompanyDefaults();

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({ skip: true }),
    );
    expect(defaults).toEqual({
      accountOwnerId: CURRENT_WORKSPACE_MEMBER_ID,
    });
  });

  it('loads the union for junctions but only applies the chosen target rule', () => {
    const person = getMockObjectMetadataItemOrThrow('person');
    const cityPredicate = buildPredicate({
      id: 'city-predicate',
      objectMetadataId: person.id,
      fieldMetadataId: getFieldId(person, 'city'),
      workspaceMemberFieldMetadataId: getFieldId(
        workspaceMemberObjectMetadataItem,
        'timeZone',
      ),
    });
    (useObjectPermissions as jest.Mock).mockReturnValue({
      objectPermissionsByObjectMetadataId: {
        [companyObjectMetadataItem.id]: createPermissions([firstNamePredicate]),
        [person.id]: createPermissions([cityPredicate]),
      },
    });
    (useFindOneRecord as jest.Mock).mockReturnValue({
      record: {
        id: CURRENT_WORKSPACE_MEMBER_ID,
        timeZone: 'UTC',
        name: { firstName: 'Alex' },
      },
    });

    const { result } = renderHook(() => useBuildRecordInputFromRLSPredicates());

    expect(useFindOneRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        recordGqlFields: { id: true, name: true, timeZone: true },
        skip: false,
      }),
    );
    expect(
      result.current.buildRecordInputFromRLSPredicates({
        objectMetadataItem: person,
      }),
    ).toEqual({ city: 'UTC' });
  });
});
