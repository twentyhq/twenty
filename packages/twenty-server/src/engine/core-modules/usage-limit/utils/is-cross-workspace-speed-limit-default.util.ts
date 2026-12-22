import { type SpeedLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/speed-limit-default-definition.type';
import { type UsageLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/usage-limit-default-definition.type';

// Every workspace shares this counter, so it cannot take one workspace's plan value
export const isCrossWorkspaceSpeedLimitDefault = (
  usageLimitDefault: UsageLimitDefaultDefinition,
): usageLimitDefault is SpeedLimitDefaultDefinition & {
  counterScope: 'crossWorkspace';
} =>
  usageLimitDefault.limitKind === 'speed' &&
  usageLimitDefault.counterScope === 'crossWorkspace';
