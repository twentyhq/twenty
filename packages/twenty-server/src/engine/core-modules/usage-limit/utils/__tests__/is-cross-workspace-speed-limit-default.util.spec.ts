import { findUsageLimitDefaults } from 'src/engine/core-modules/usage-limit/utils/find-usage-limit-defaults.util';
import { isCrossWorkspaceSpeedLimitDefault } from 'src/engine/core-modules/usage-limit/utils/is-cross-workspace-speed-limit-default.util';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';

const findCrossWorkspaceVariables = (resourceType: UsageResourceType) => [
  ...new Set(
    findUsageLimitDefaults({ resourceType })
      .filter(isCrossWorkspaceSpeedLimitDefault)
      .map(({ limitValueConfigVariable }) => limitValueConfigVariable),
  ),
];

describe('isCrossWorkspaceSpeedLimitDefault', () => {
  it('keeps only the speed defaults whose counter every workspace shares', () => {
    expect(findCrossWorkspaceVariables(UsageResourceType.API)).toEqual([
      'APPLICATION_API_RATE_LIMITING_LIMIT',
    ]);
    expect(findCrossWorkspaceVariables(UsageResourceType.EMAIL)).toEqual([
      'EMAIL_SEND_RATE_LIMITING_LIMIT',
    ]);
  });

  it.each([UsageResourceType.STORAGE, UsageResourceType.AI])(
    'leaves out the stock and quota defaults of %s',
    (resourceType) => {
      expect(findUsageLimitDefaults({ resourceType })).not.toHaveLength(0);
      expect(findCrossWorkspaceVariables(resourceType)).toEqual([]);
    },
  );
});
