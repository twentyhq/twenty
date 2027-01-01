import { type UsageLimitDefaultDefinition } from 'src/engine/core-modules/usage-limit/types/usage-limit-default-definition.type';

// Every workspace shares this counter, so it cannot take one workspace's plan value
export const isCrossWorkspaceSpeedLimitDefault = (
  usageLimitDefault: UsageLimitDefaultDefinition,
): boolean =>
  usageLimitDefault.limitKind === 'speed' &&
  usageLimitDefault.counterScope === 'crossWorkspace';
