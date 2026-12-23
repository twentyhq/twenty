import { plural } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type PlanPriceInclusion } from '@/marketplace/types/PlanPriceInclusion';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

export const getPlanQuantityLines = ({
  per,
  inclusion: { includedPerWorkspaceMember, includedPerWorkspace },
}: {
  per?: `${ApplicationBillingPriceUnit}` | null;
  inclusion: Pick<
    PlanPriceInclusion,
    'includedPerWorkspaceMember' | 'includedPerWorkspace'
  >;
}): string[] => {
  if (per === ApplicationBillingPriceUnit.WORKSPACE_MEMBER) {
    return isDefined(includedPerWorkspace)
      ? [
          plural(includedPerWorkspace, {
            one: 'Your plan includes # member',
            other: 'Your plan includes # members',
          }),
        ]
      : [];
  }

  return [
    ...(isDefined(includedPerWorkspaceMember)
      ? [
          plural(includedPerWorkspaceMember, {
            one: 'Your plan includes # account per member',
            other: 'Your plan includes # accounts per member',
          }),
        ]
      : []),
    ...(isDefined(includedPerWorkspace)
      ? [
          plural(includedPerWorkspace, {
            one: 'Your plan includes # account for the workspace',
            other: 'Your plan includes # accounts for the workspace',
          }),
        ]
      : []),
  ];
};
