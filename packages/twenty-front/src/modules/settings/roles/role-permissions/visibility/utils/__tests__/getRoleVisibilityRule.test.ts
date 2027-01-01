import {
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';

import { getRoleVisibilityRule } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityRule';

const SALES_REP = '20202020-0000-4000-8000-000000000001';
const SALES_MANAGER = '20202020-0000-4000-8000-000000000002';
const GUEST = '20202020-0000-4000-8000-000000000003';
const ALL_ROLES = [SALES_REP, SALES_MANAGER, GUEST];

const roleComparison = ({
  operator,
  roleUniversalIdentifier,
}: {
  operator: 'EQUAL' | 'NOT_EQUAL';
  roleUniversalIdentifier: string;
}): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator,
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: roleUniversalIdentifier },
});

const group = ({
  logicalOperator,
  children,
}: {
  logicalOperator: 'AND' | 'OR';
  children: ConditionalEvaluationNode[];
}): ConditionalEvaluationNode => ({ type: 'GROUP', logicalOperator, children });

const STAGE_IS_WON: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier: 'stage-field',
  },
  right: { type: 'LITERAL', value: 'WON' },
};

const classify = (conditionalAvailability: ConditionalEvaluationNode | null) =>
  getRoleVisibilityRule({
    conditionalAvailability,
    roleUniversalIdentifier: SALES_REP,
    allRoleUniversalIdentifiers: ALL_ROLES,
  });

describe('getRoleVisibilityRule', () => {
  it('returns nothing without a rule', () => {
    expect(classify(null)).toBeNull();
  });

  it('returns nothing when the rule names other roles only', () => {
    expect(
      classify(
        roleComparison({
          operator: 'EQUAL',
          roleUniversalIdentifier: SALES_MANAGER,
        }),
      ),
    ).toBeNull();
    expect(
      classify(
        roleComparison({
          operator: 'NOT_EQUAL',
          roleUniversalIdentifier: GUEST,
        }),
      ),
    ).toBeNull();
  });

  it('reads "is" this role as shown only to it', () => {
    expect(
      classify(
        roleComparison({
          operator: 'EQUAL',
          roleUniversalIdentifier: SALES_REP,
        }),
      ),
    ).toEqual({
      type: 'shownOnlyToRole',
    });
  });

  it('reads "is any of" this role and another as shown to both', () => {
    expect(
      classify(
        group({
          logicalOperator: 'OR',
          children: [
            roleComparison({
              operator: 'EQUAL',
              roleUniversalIdentifier: SALES_REP,
            }),
            roleComparison({
              operator: 'EQUAL',
              roleUniversalIdentifier: SALES_MANAGER,
            }),
          ],
        }),
      ),
    ).toEqual({
      type: 'shownToRoleAndOtherRoles',
      otherRoleUniversalIdentifiers: [SALES_MANAGER],
    });
  });

  it('reads "is none of" this role as hidden from it', () => {
    expect(
      classify(
        group({
          logicalOperator: 'AND',
          children: [
            roleComparison({
              operator: 'NOT_EQUAL',
              roleUniversalIdentifier: SALES_REP,
            }),
            roleComparison({
              operator: 'NOT_EQUAL',
              roleUniversalIdentifier: GUEST,
            }),
          ],
        }),
      ),
    ).toEqual({ type: 'hiddenFromRole' });
  });

  it('reads a rule that also tests the record or the device as depending on both', () => {
    expect(
      classify(
        group({
          logicalOperator: 'AND',
          children: [
            roleComparison({
              operator: 'EQUAL',
              roleUniversalIdentifier: SALES_REP,
            }),
            STAGE_IS_WON,
            buildDeviceConditionalEvaluationNode('DESKTOP'),
          ],
        }),
      ),
    ).toEqual({
      type: 'dependsOnRoleAndOtherTests',
      otherTests: [
        { type: 'recordField', fieldUniversalIdentifier: 'stage-field' },
        { type: 'device' },
      ],
    });
  });

  it('lists each other test once', () => {
    expect(
      classify(
        group({
          logicalOperator: 'OR',
          children: [
            group({
              logicalOperator: 'AND',
              children: [
                roleComparison({
                  operator: 'EQUAL',
                  roleUniversalIdentifier: SALES_REP,
                }),
                STAGE_IS_WON,
              ],
            }),
            group({
              logicalOperator: 'AND',
              children: [
                roleComparison({
                  operator: 'EQUAL',
                  roleUniversalIdentifier: GUEST,
                }),
                STAGE_IS_WON,
              ],
            }),
          ],
        }),
      ),
    ).toEqual({
      type: 'dependsOnRoleAndOtherTests',
      otherTests: [
        { type: 'recordField', fieldUniversalIdentifier: 'stage-field' },
      ],
    });
  });

  it('returns nothing when the rule names the role but shows to every role', () => {
    expect(
      classify(
        group({
          logicalOperator: 'OR',
          children: [
            roleComparison({
              operator: 'EQUAL',
              roleUniversalIdentifier: SALES_REP,
            }),
            roleComparison({
              operator: 'NOT_EQUAL',
              roleUniversalIdentifier: SALES_REP,
            }),
          ],
        }),
      ),
    ).toBeNull();
  });
});
