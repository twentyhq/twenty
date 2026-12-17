import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import {
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: jest.fn(),
}));
jest.mock('@/object-record/hooks/useObjectPermissions', () => ({
  useObjectPermissions: jest.fn(),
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

const buildDefaults = (
  predicates: RowLevelPermissionPredicate[],
  member: typeof mockedWorkspaceMemberData | null = mockedWorkspaceMemberData,
) => {
  const store = createStore();
  store.set(currentWorkspaceMemberState.atom, member);

  jest.mocked(useObjectMetadataItem).mockReturnValue({
    objectMetadataItem: workspaceMember,
  });
  jest.mocked(useObjectPermissions).mockReturnValue({
    objectPermissionsByObjectMetadataId: {
      [company.id]: {
        ...getDefaultObjectPermissions(),
        canCreateAllRecords: false,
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
      },
    },
  });

  const { result } = renderHook(() => useBuildRecordInputFromRLSPredicates(), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });

  return result.current.buildRecordInputFromRLSPredicates({
    objectMetadataItem: company,
  });
};

describe('useBuildRecordInputFromRLSPredicates', () => {
  it('prefills the current owner and static values together', () => {
    expect(buildDefaults([ownerPredicate, namePredicate])).toEqual({
      accountOwnerId: mockedWorkspaceMemberData.id,
      name: 'Acme',
    });
  });

  it('keeps static defaults when no member is available', () => {
    expect(buildDefaults([ownerPredicate, namePredicate], null)).toEqual({
      name: 'Acme',
    });
  });

  it('skips member profile fields even when available in state', () => {
    expect(
      buildDefaults([
        {
          ...namePredicate,
          value: null,
          workspaceMemberFieldMetadataId: getFieldId(
            workspaceMember,
            'timeZone',
          ),
        },
      ]),
    ).toEqual({});
  });

  it('skips relation traversals on either side of the rule', () => {
    expect(
      buildDefaults([
        {
          ...ownerPredicate,
          workspaceMemberRelationFieldMetadataId: getFieldId(
            workspaceMember,
            'accountOwnerForCompanies',
          ),
        },
        {
          ...namePredicate,
          relationFieldMetadataId: getFieldId(company, 'people'),
        },
      ]),
    ).toEqual({});
  });

  it('does not assign the current member when the rule excludes them', () => {
    expect(
      buildDefaults([
        {
          ...ownerPredicate,
          operand: RowLevelPermissionPredicateOperand.IS_NOT,
        },
      ]),
    ).toEqual({});
  });
});
