import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import {
  type ObjectRecord,
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { useBuildRecordInputFromRLSPredicates } from '@/object-record/hooks/useBuildRecordInputFromRLSPredicates';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: jest.fn(),
}));
jest.mock('@/object-record/hooks/useObjectPermissions', () => ({
  useObjectPermissions: jest.fn(),
}));

const memberId = mockedWorkspaceMemberData.id;

const company = getMockObjectMetadataItemOrThrow('company');
const memberMetadata = getMockObjectMetadataItemOrThrow('workspaceMember');

const getFieldId = (objectMetadataItem: typeof company, fieldName: string) =>
  getMockFieldMetadataItemOrThrow({ objectMetadataItem, fieldName }).id;

const buildPredicate = (
  predicate: Pick<
    RowLevelPermissionPredicate,
    'id' | 'fieldMetadataId' | 'workspaceMemberFieldMetadataId'
  > &
    Partial<RowLevelPermissionPredicate>,
): RowLevelPermissionPredicate => ({
  objectMetadataId: company.id,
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
  fieldMetadataId: getFieldId(company, 'accountOwner'),
  workspaceMemberFieldMetadataId: getFieldId(memberMetadata, 'id'),
});

const namePredicate = buildPredicate({
  id: 'name-predicate',
  fieldMetadataId: getFieldId(company, 'name'),
  workspaceMemberFieldMetadataId: getFieldId(memberMetadata, 'name'),
  workspaceMemberSubFieldName: 'firstName',
});

const buildDefaults = (
  recordFields: ObjectRecord | null,
  predicates: RowLevelPermissionPredicate[],
  fields = memberMetadata.fields,
  store = createStore(),
) => {
  store.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    timeZone: 'Europe/Paris',
    recordFields,
  });
  jest.mocked(useObjectMetadataItem).mockReturnValue({
    objectMetadataItem: { ...memberMetadata, fields },
  });
  const companyPermissions: ObjectRecordsPermissions = {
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
  };

  jest.mocked(useObjectPermissions).mockReturnValue({
    objectPermissionsByObjectMetadataId: {
      [company.id]: companyPermissions,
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
  it.each([
    null,
    { id: memberId },
    { id: 'other-member', name: { firstName: 'Other' } },
  ])(
    'keeps only the trusted ID when member fields are unavailable (%p)',
    (record) => {
      expect(buildDefaults(record, [ownerPredicate, namePredicate])).toEqual({
        accountOwnerId: memberId,
      });
    },
  );

  it('only uses the server-provided time zone, never the profile preference', () => {
    const predicate = buildPredicate({
      id: 'time-zone',
      fieldMetadataId: getFieldId(company, 'name'),
      workspaceMemberFieldMetadataId: getFieldId(memberMetadata, 'timeZone'),
    });

    expect(buildDefaults({ id: memberId }, [predicate])).toEqual({});
    expect(
      buildDefaults({ id: memberId, timeZone: 'UTC' }, [predicate]),
    ).toEqual({
      name: 'UTC',
    });
  });

  it.each([
    {
      member: { updatedAt: '2026-03-01', name: { firstName: 'Alex' } },
      expected: { name: 'Sam' },
    },
    {
      member: { updatedAt: '2026-03-03', name: { firstName: 'Alex' } },
      expected: { name: 'Alex' },
    },
    { member: { updatedAt: '2026-03-01' }, expected: {} },
    { member: { updatedAt: '2026-03-01', name: null }, expected: {} },
    {
      member: { updatedAt: '2026-03-01', name: { firstName: null } },
      expected: {},
    },
  ])(
    'only uses newer store values for fields the session received ($member)',
    ({ member, expected }) => {
      const store = createStore();
      store.set(recordStoreFamilyState.atomFamily(memberId), {
        __typename: 'WorkspaceMember',
        id: memberId,
        updatedAt: '2026-03-02',
        name: { firstName: 'Sam' },
      });

      expect(
        buildDefaults(
          { id: memberId, ...member },
          [namePredicate],
          memberMetadata.fields,
          store,
        ),
      ).toEqual(expected);
    },
  );

  it('uses direct member values, skipping collections and traversals', () => {
    const ownedCompaniesId = getFieldId(
      memberMetadata,
      'accountOwnerForCompanies',
    );
    const record = {
      id: memberId,
      name: { firstName: 'Alex' },
      calendarStartDay: 0,
      accountOwnerForCompanies: [{ id: 'company' }],
    };
    const defaults = buildDefaults(record, [
      namePredicate,
      buildPredicate({
        id: 'employees',
        fieldMetadataId: getFieldId(company, 'employees'),
        workspaceMemberFieldMetadataId: getFieldId(
          memberMetadata,
          'calendarStartDay',
        ),
      }),
      { ...ownerPredicate, workspaceMemberFieldMetadataId: ownedCompaniesId },
      {
        ...ownerPredicate,
        workspaceMemberRelationFieldMetadataId: ownedCompaniesId,
      },
      { ...ownerPredicate, fieldMetadataId: getFieldId(company, 'people') },
    ]);

    expect(defaults).toEqual({ name: 'Alex', employees: 0 });
  });

  it('uses the foreign key for a member relation and preserves static defaults', () => {
    const manager = {
      ...getMockFieldMetadataItemOrThrow({
        objectMetadataItem: company,
        fieldName: 'accountOwner',
      }),
      id: 'manager-field',
      name: 'manager',
    };
    const defaults = buildDefaults(
      { id: memberId, managerId: 'manager-id' },
      [
        { ...ownerPredicate, workspaceMemberFieldMetadataId: manager.id },
        {
          ...namePredicate,
          workspaceMemberFieldMetadataId: null,
          workspaceMemberSubFieldName: null,
          value: 'Acme',
        },
      ],
      [manager],
    );

    expect(defaults).toEqual({ accountOwnerId: 'manager-id', name: 'Acme' });
  });
});
