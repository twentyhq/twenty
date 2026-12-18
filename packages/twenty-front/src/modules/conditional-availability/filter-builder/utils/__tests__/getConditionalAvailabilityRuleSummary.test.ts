import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { type ConditionalAvailabilityFilter } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilter';
import { getConditionalAvailabilityFilterFields } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterFields';
import { getConditionalAvailabilityRuleSummary } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityRuleSummary';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

const ADMIN_ROLE_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000001';

const FILTER_FIELDS = getConditionalAvailabilityFilterFields({
  roles: [
    {
      label: 'Admin',
      universalIdentifier: ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
      canBeAssignedToUsers: true,
    },
  ],
  workspaceMembers: [],
});

const ROLE_IS_ADMIN: ConditionalAvailabilityFilter = {
  type: 'filter',
  id: 'role-filter',
  variable: 'currentRole',
  operator: 'isAnyOf',
  values: [ADMIN_ROLE_UNIVERSAL_IDENTIFIER],
};

const DEVICE_IS_MOBILE: ConditionalAvailabilityFilter = {
  type: 'filter',
  id: 'device-filter',
  variable: 'device',
  operator: 'is',
  values: ['MOBILE'],
};

const getSummary = (filters: ConditionalAvailabilityFilter[]) => {
  const conditionalAvailability =
    convertConditionalAvailabilityFilterOrGroupToNode({
      filterOrGroup: {
        type: 'filterGroup',
        id: 'root',
        logicalOperator: 'AND',
        children: filters,
      },
    });

  assertIsDefinedOrThrow(conditionalAvailability);

  return getConditionalAvailabilityRuleSummary({
    conditionalAvailability,
    filterFields: FILTER_FIELDS,
  });
};

describe('getConditionalAvailabilityRuleSummary', () => {
  it('should describe a single rule with its field, operator and value labels', () => {
    expect(getSummary([ROLE_IS_ADMIN])).toBe('Role is Admin');
  });

  it('should describe the first rule and count the others', () => {
    expect(getSummary([ROLE_IS_ADMIN, DEVICE_IS_MOBILE])).toBe(
      'Role is Admin and 1 more',
    );
  });

  it('should name only the field when a value has no label', () => {
    expect(
      getSummary([{ ...ROLE_IS_ADMIN, values: ['deleted-role-identifier'] }]),
    ).toBe('Rule on Role');
  });

  it('should fall back to a generic label for a rule the builder cannot read', () => {
    expect(
      getConditionalAvailabilityRuleSummary({
        conditionalAvailability: {
          type: 'COMPARISON',
          operator: 'EQUAL',
          left: { type: 'VARIABLE', path: 'unknown.path' },
          right: { type: 'LITERAL', value: 'value' },
        },
        filterFields: FILTER_FIELDS,
      }),
    ).toBe('Custom rule');
  });
});
