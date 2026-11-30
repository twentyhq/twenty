import { convertConditionalAvailabilityFilterOrGroupToNode } from '@/conditional-availability/filter-builder/filters-to-nodes/utils/convertConditionalAvailabilityFilterOrGroupToNode';
import { convertConditionalAvailabilityNodeToFilterGroup } from '@/conditional-availability/filter-builder/nodes-to-filters/utils/convertConditionalAvailabilityNodeToFilterGroup';
import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import {
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import { FieldMetadataType } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { IconTag } from 'twenty-ui/icon';

const ADMIN_ROLE_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000001';
const SALES_ROLE_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000002';
const WORKSPACE_MEMBER_ID = '20202020-1111-4000-8000-000000000001';
const OTHER_WORKSPACE_MEMBER_ID = '20202020-1111-4000-8000-000000000002';

const comparison = ({
  operator,
  variablePath,
  value,
}: {
  operator: 'EQUAL' | 'NOT_EQUAL';
  variablePath: string;
  value: string;
}): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator,
  left: { type: 'VARIABLE', path: variablePath },
  right: { type: 'LITERAL', value },
});

const roleIs = (roleUniversalIdentifier: string) =>
  comparison({
    operator: 'EQUAL',
    variablePath: 'currentRole.universalIdentifier',
    value: roleUniversalIdentifier,
  });

const workspaceMemberIsNot = (workspaceMemberId: string) =>
  comparison({
    operator: 'NOT_EQUAL',
    variablePath: 'currentWorkspaceMember.id',
    value: workspaceMemberId,
  });

const DEVICE_IS_MOBILE = buildDeviceConditionalEvaluationNode('MOBILE');

const STAGE_FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'stage-universal-identifier',
};

const ACCOUNT_OWNER_FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  relationFieldUniversalIdentifier: 'account-owner-universal-identifier',
  fieldUniversalIdentifier: 'workspace-member-id-universal-identifier',
};

const NAME_FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'name-universal-identifier',
};

const IDEAL_CUSTOMER_PROFILE_FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'ideal-customer-profile-universal-identifier',
};

const EMPLOYEES_FIELD: ExpressionFieldNode = {
  type: 'FIELD',
  record: 'currentRecord',
  fieldUniversalIdentifier: 'employees-universal-identifier',
};

const FILTER_FIELDS: ConditionalAvailabilityFilterField[] = [
  {
    key: 'stage-universal-identifier',
    variable: 'currentRecord',
    field: STAGE_FIELD,
    sectionLabel: 'Company',
    label: 'Stage',
    Icon: IconTag,
    options: [],
  },
  {
    key: 'name-universal-identifier',
    variable: 'currentRecord',
    field: NAME_FIELD,
    fieldType: FieldMetadataType.TEXT,
    sectionLabel: 'Company',
    label: 'Name',
    Icon: IconTag,
    options: [],
  },
  {
    key: 'ideal-customer-profile-universal-identifier',
    variable: 'currentRecord',
    field: IDEAL_CUSTOMER_PROFILE_FIELD,
    fieldType: FieldMetadataType.BOOLEAN,
    sectionLabel: 'Company',
    label: 'Ideal customer profile',
    Icon: IconTag,
    options: [],
  },
  {
    key: 'employees-universal-identifier',
    variable: 'currentRecord',
    field: EMPLOYEES_FIELD,
    fieldType: FieldMetadataType.NUMBER,
    sectionLabel: 'Company',
    label: 'Employees',
    Icon: IconTag,
    options: [],
  },
];

const STAGE_IS_WON = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: STAGE_FIELD,
  right: { type: 'LITERAL', value: 'WON' },
} as const satisfies ConditionalEvaluationNode;

const NAME_IS_ACME = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: NAME_FIELD,
  right: { type: 'LITERAL', value: 'Acme' },
} as const satisfies ConditionalEvaluationNode;

const EMPLOYEES_IS_500 = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: EMPLOYEES_FIELD,
  right: { type: 'LITERAL', value: 500 },
} as const satisfies ConditionalEvaluationNode;

const getFilterGroupOrThrow = (node: ConditionalEvaluationNode) => {
  const filterGroup = convertConditionalAvailabilityNodeToFilterGroup({
    node,
    filterFields: FILTER_FIELDS,
  });

  assertIsDefinedOrThrow(filterGroup);

  expect(
    convertConditionalAvailabilityFilterOrGroupToNode({
      filterOrGroup: filterGroup,
    }),
  ).toEqual(node);

  return filterGroup;
};

describe('convertConditionalAvailabilityNodeToFilterGroup', () => {
  it('should read a chain of roles as one filter and a device as another', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'AND',
      children: [
        {
          type: 'GROUP',
          logicalOperator: 'OR',
          children: [
            roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER),
            roleIs(SALES_ROLE_UNIVERSAL_IDENTIFIER),
          ],
        },
        DEVICE_IS_MOBILE,
      ],
    });

    expect(filterGroup).toMatchObject({
      logicalOperator: 'AND',
      children: [
        {
          type: 'filter',
          variable: 'currentRole',
          operator: 'isAnyOf',
          values: [
            ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
            SALES_ROLE_UNIVERSAL_IDENTIFIER,
          ],
        },
        {
          type: 'filter',
          variable: 'device',
          operator: 'is',
          values: ['MOBILE'],
        },
      ],
    });
  });

  it('should read one workspace member as "is not" and several as "is none of"', () => {
    expect(
      getFilterGroupOrThrow(workspaceMemberIsNot(WORKSPACE_MEMBER_ID)).children,
    ).toMatchObject([
      {
        type: 'filter',
        variable: 'currentWorkspaceMember',
        operator: 'isNot',
        values: [WORKSPACE_MEMBER_ID],
      },
    ]);

    expect(
      getFilterGroupOrThrow({
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [
          workspaceMemberIsNot(WORKSPACE_MEMBER_ID),
          workspaceMemberIsNot(OTHER_WORKSPACE_MEMBER_ID),
        ],
      }).children,
    ).toMatchObject([
      {
        type: 'filter',
        variable: 'currentWorkspaceMember',
        operator: 'isNoneOf',
        values: [WORKSPACE_MEMBER_ID, OTHER_WORKSPACE_MEMBER_ID],
      },
    ]);
  });

  it('should read a nested group of filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'AND',
      children: [
        roleIs(SALES_ROLE_UNIVERSAL_IDENTIFIER),
        {
          type: 'GROUP',
          logicalOperator: 'OR',
          children: [roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER), DEVICE_IS_MOBILE],
        },
      ],
    });

    expect(filterGroup.children).toMatchObject([
      {
        type: 'filter',
        variable: 'currentRole',
        values: [SALES_ROLE_UNIVERSAL_IDENTIFIER],
      },
      {
        type: 'filterGroup',
        logicalOperator: 'OR',
        children: [
          {
            variable: 'currentRole',
            values: [ADMIN_ROLE_UNIVERSAL_IDENTIFIER],
          },
          { variable: 'device', values: ['MOBILE'] },
        ],
      },
    ]);
  });

  it('should keep two devices joined by "or" as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        DEVICE_IS_MOBILE,
        buildDeviceConditionalEvaluationNode('DESKTOP'),
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { variable: 'device', operator: 'is', values: ['MOBILE'] },
      { variable: 'device', operator: 'is', values: ['DESKTOP'] },
    ]);
  });

  it('should keep two roles joined by "and" as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'AND',
      children: [
        roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER),
        roleIs(SALES_ROLE_UNIVERSAL_IDENTIFIER),
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { variable: 'currentRole', values: [ADMIN_ROLE_UNIVERSAL_IDENTIFIER] },
      { variable: 'currentRole', values: [SALES_ROLE_UNIVERSAL_IDENTIFIER] },
    ]);
  });

  it('should keep the same value twice as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER),
        roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER),
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { variable: 'currentRole', values: [ADMIN_ROLE_UNIVERSAL_IDENTIFIER] },
      { variable: 'currentRole', values: [ADMIN_ROLE_UNIVERSAL_IDENTIFIER] },
    ]);
  });

  it('should read several values of a select record field as one "is any of" filter', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        { ...STAGE_IS_WON },
        { ...STAGE_IS_WON, right: { type: 'LITERAL', value: 'LOST' } },
      ],
    });

    expect(filterGroup.children).toMatchObject([
      {
        type: 'filter',
        field: STAGE_FIELD,
        operator: 'isAnyOf',
        values: ['WON', 'LOST'],
      },
    ]);
  });

  it('should read a record field compared with the current workspace member as "Me"', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'COMPARISON',
      operator: 'NOT_EQUAL',
      left: ACCOUNT_OWNER_FIELD,
      right: { type: 'VARIABLE', path: 'currentWorkspaceMember.id' },
    });

    expect(filterGroup.children).toMatchObject([
      {
        type: 'filter',
        field: ACCOUNT_OWNER_FIELD,
        operator: 'isNot',
        values: [CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID],
      },
    ]);
  });

  it('should keep a select option whose value is the "Me" value as a plain option', () => {
    const filterGroup = getFilterGroupOrThrow({
      ...STAGE_IS_WON,
      right: {
        type: 'LITERAL',
        value: CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
      },
    });

    expect(filterGroup.children).toMatchObject([
      {
        field: STAGE_FIELD,
        operator: 'is',
        values: [CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID],
      },
    ]);
  });

  it('should keep two record fields as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        { ...STAGE_IS_WON, left: ACCOUNT_OWNER_FIELD },
        { ...STAGE_IS_WON, right: { type: 'LITERAL', value: 'LOST' } },
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { field: ACCOUNT_OWNER_FIELD, operator: 'is', values: ['WON'] },
      { field: STAGE_FIELD, operator: 'is', values: ['LOST'] },
    ]);
  });

  it('should read a record field compared with a yes or no value', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: IDEAL_CUSTOMER_PROFILE_FIELD,
      right: { type: 'LITERAL', value: false },
    });

    expect(filterGroup.children).toMatchObject([
      {
        field: IDEAL_CUSTOMER_PROFILE_FIELD,
        operator: 'is',
        values: [false],
      },
    ]);
  });

  it('should keep two values of a text record field as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        { ...NAME_IS_ACME },
        { ...NAME_IS_ACME, right: { type: 'LITERAL', value: 'Globex' } },
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { field: NAME_FIELD, operator: 'is', values: ['Acme'] },
      { field: NAME_FIELD, operator: 'is', values: ['Globex'] },
    ]);
  });

  it('should read a number record field compared with "greater than or equal"', () => {
    const filterGroup = getFilterGroupOrThrow({
      ...EMPLOYEES_IS_500,
      operator: 'GREATER_THAN_OR_EQUAL',
    });

    expect(filterGroup.children).toMatchObject([
      {
        field: EMPLOYEES_FIELD,
        operator: 'greaterThanOrEqual',
        values: [500],
      },
    ]);
  });

  it('should keep two values of a number record field as two filters', () => {
    const filterGroup = getFilterGroupOrThrow({
      type: 'GROUP',
      logicalOperator: 'OR',
      children: [
        { ...EMPLOYEES_IS_500 },
        { ...EMPLOYEES_IS_500, right: { type: 'LITERAL', value: 1000 } },
      ],
    });

    expect(filterGroup.children).toMatchObject([
      { field: EMPLOYEES_FIELD, operator: 'is', values: [500] },
      { field: EMPLOYEES_FIELD, operator: 'is', values: [1000] },
    ]);
  });

  it.each<{ title: string; node: ConditionalEvaluationNode }>([
    {
      title: 'a record field compared with an empty text',
      node: { ...STAGE_IS_WON, right: { type: 'LITERAL', value: '' } },
    },
    {
      title: 'a record field compared with another variable',
      node: { ...STAGE_IS_WON, right: { type: 'VARIABLE', path: 'device' } },
    },
    {
      title: 'a select field compared with the current workspace member',
      node: {
        ...STAGE_IS_WON,
        right: { type: 'VARIABLE', path: 'currentWorkspaceMember.id' },
      },
    },
    {
      title: 'a record field compared with an order operator',
      node: { ...STAGE_IS_WON, operator: 'GREATER_THAN' },
    },
    {
      title: 'a third level of groups',
      node: {
        type: 'GROUP',
        logicalOperator: 'AND',
        children: [
          DEVICE_IS_MOBILE,
          {
            type: 'GROUP',
            logicalOperator: 'OR',
            children: [
              roleIs(ADMIN_ROLE_UNIVERSAL_IDENTIFIER),
              {
                type: 'GROUP',
                logicalOperator: 'AND',
                children: [
                  DEVICE_IS_MOBILE,
                  roleIs(SALES_ROLE_UNIVERSAL_IDENTIFIER),
                ],
              },
            ],
          },
        ],
      },
    },
    {
      title: 'a negation',
      node: { type: 'NOT', child: DEVICE_IS_MOBILE },
    },
    {
      title: 'a device that is not a device',
      node: comparison({
        operator: 'EQUAL',
        variablePath: 'device',
        value: 'TABLET',
      }),
    },
    {
      title: 'a device excluded',
      node: comparison({
        operator: 'NOT_EQUAL',
        variablePath: 'device',
        value: 'MOBILE',
      }),
    },
    {
      title: 'a comparison other than "equal" or "not equal"',
      node: {
        type: 'COMPARISON',
        operator: 'GREATER_THAN',
        left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
        right: { type: 'LITERAL', value: ADMIN_ROLE_UNIVERSAL_IDENTIFIER },
      },
    },
    {
      title: 'a variable the builder has no filter for',
      node: comparison({
        operator: 'EQUAL',
        variablePath: 'featureFlags.IS_AI_ENABLED',
        value: 'true',
      }),
    },
  ])('should not read $title as filters', ({ node }) => {
    expect(
      convertConditionalAvailabilityNodeToFilterGroup({
        node,
        filterFields: FILTER_FIELDS,
      }),
    ).toBeNull();
  });
});
