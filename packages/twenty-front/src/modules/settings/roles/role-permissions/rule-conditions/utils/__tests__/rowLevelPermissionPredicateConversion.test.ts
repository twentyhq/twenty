import {
  type FlattenedRowLevelPermissionPredicateManifest,
  type RowLevelPermissionRuleLink,
} from 'twenty-shared/application';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getPredicateFromManifest } from '@/settings/roles/role-permissions/rule-conditions/utils/getPredicateFromManifest';
import {
  convertPredicateToRecordFilter,
  convertRecordFilterToPredicateManifest,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMPANY_NAME_FIELD = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'name',
});

const FIELD_IDS: [universalIdentifier: string, id: string][] = [
  [COMPANY_NAME_FIELD.universalIdentifier, COMPANY_NAME_FIELD.id],
  ['membership-company', 'membership-company-id'],
  ['member-memberships', 'member-memberships-id'],
  ['membership-role', 'membership-role-id'],
];

const RULE: RowLevelPermissionRuleLink & { objectUniversalIdentifier: string } =
  {
    objectUniversalIdentifier: 'company',
    rowLevelPermissionRuleUniversalIdentifier: 'rule',
  };

const VALUE_PREDICATE: FlattenedRowLevelPermissionPredicateManifest = {
  ...RULE,
  universalIdentifier: 'predicate',
  predicateGroupUniversalIdentifier: 'group',
  fieldUniversalIdentifier: COMPANY_NAME_FIELD.universalIdentifier,
  relationFieldUniversalIdentifier: null,
  operand: RowLevelPermissionPredicateOperand.CONTAINS,
  value: 'Acme',
  subFieldName: null,
  workspaceMemberFieldUniversalIdentifier: null,
  workspaceMemberSubFieldName: null,
  workspaceMemberRelationFieldUniversalIdentifier: null,
  workspaceMemberRelationFilterFieldUniversalIdentifier: null,
  workspaceMemberRelationFilterValues: null,
  position: 1,
};

const MEMBERSHIP_PREDICATE: FlattenedRowLevelPermissionPredicateManifest = {
  ...VALUE_PREDICATE,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  workspaceMemberFieldUniversalIdentifier: 'membership-company',
  workspaceMemberRelationFieldUniversalIdentifier: 'member-memberships',
  workspaceMemberRelationFilterFieldUniversalIdentifier: 'membership-role',
  workspaceMemberRelationFilterValues: ['LEAD'],
};

describe('rowLevelPermissionPredicateConversion', () => {
  it.each([
    ['a value', VALUE_PREDICATE],
    ['a relation of the member', MEMBERSHIP_PREDICATE],
    [
      'a member field the page does not know',
      {
        ...MEMBERSHIP_PREDICATE,
        workspaceMemberFieldUniversalIdentifier: 'unknown-field',
      },
    ],
  ])(
    'should leave a condition on %s unchanged when its rule is only opened',
    (_, predicateManifest) => {
      const filter = convertPredicateToRecordFilter(
        getPredicateFromManifest({
          predicateManifest,
          fieldMetadataIdByUniversalIdentifier: new Map(FIELD_IDS),
        }),
        COMPANY_NAME_FIELD,
      );

      expect(filter).not.toBeNull();
      expect(
        isDefined(filter) &&
          convertRecordFilterToPredicateManifest({
            filter,
            fieldUniversalIdentifierById: new Map(
              FIELD_IDS.map(([universalIdentifier, id]) => [
                id,
                universalIdentifier,
              ]),
            ),
            ...RULE,
          }),
      ).toEqual(predicateManifest);
    },
  );
});
