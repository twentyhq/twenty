import { buildCurrentRoleConditionalEvaluationNode } from '@/conditional-evaluation/common/utils/buildCurrentRoleConditionalEvaluationNode';
import { evaluateConditionalEvaluationNode } from '@/conditional-evaluation/evaluate/utils/evaluateConditionalEvaluationNode';
import { validateConditionalEvaluationNode } from '@/conditional-evaluation/validate/utils/validateConditionalEvaluationNode';

const SALES_ROLE_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000001';
const SUPPORT_ROLE_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000002';

describe('buildCurrentRoleConditionalEvaluationNode', () => {
  it('should build a rule a page layout widget accepts', () => {
    expect(
      validateConditionalEvaluationNode({
        node: buildCurrentRoleConditionalEvaluationNode(
          SALES_ROLE_UNIVERSAL_IDENTIFIER,
        ),
        metadataName: 'pageLayoutWidget',
      }),
    ).toMatchObject({ isValid: true });
  });

  it.each([
    [SALES_ROLE_UNIVERSAL_IDENTIFIER, true],
    [SUPPORT_ROLE_UNIVERSAL_IDENTIFIER, false],
  ] as const)(
    'should build a sales role rule that, when the current role is %s, gives %s',
    (currentRoleUniversalIdentifier, isVisible) => {
      expect(
        evaluateConditionalEvaluationNode({
          node: buildCurrentRoleConditionalEvaluationNode(
            SALES_ROLE_UNIVERSAL_IDENTIFIER,
          ),
          context: {
            currentRole: {
              universalIdentifier: currentRoleUniversalIdentifier,
            },
          },
        }),
      ).toBe(isVisible);
    },
  );

  it('should build a rule that hides the item when there is no current role', () => {
    expect(
      evaluateConditionalEvaluationNode({
        node: buildCurrentRoleConditionalEvaluationNode(
          SALES_ROLE_UNIVERSAL_IDENTIFIER,
        ),
        context: {},
      }),
    ).toBe(false);
  });
});
