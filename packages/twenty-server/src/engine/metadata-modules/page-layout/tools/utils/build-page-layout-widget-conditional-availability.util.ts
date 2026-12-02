import {
  buildCurrentRoleConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationDevice,
  type ConditionalEvaluationNode,
  joinConditionalEvaluationNodes,
} from 'twenty-shared/conditional-evaluation';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const buildPageLayoutWidgetConditionalAvailability = ({
  device,
  roleUniversalIdentifiers,
}: {
  device: ConditionalEvaluationDevice | undefined;
  roleUniversalIdentifiers: string[];
}): ConditionalEvaluationNode =>
  joinConditionalEvaluationNodes({
    logicalOperator: 'AND',
    nodes: [
      ...(isNonEmptyArray(roleUniversalIdentifiers)
        ? [
            joinConditionalEvaluationNodes({
              logicalOperator: 'OR',
              nodes: roleUniversalIdentifiers.map(
                buildCurrentRoleConditionalEvaluationNode,
              ),
            }),
          ]
        : []),
      ...(isDefined(device)
        ? [buildDeviceConditionalEvaluationNode(device)]
        : []),
    ],
  });
