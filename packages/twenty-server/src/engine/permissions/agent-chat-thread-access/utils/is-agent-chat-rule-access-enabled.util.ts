import { FeatureFlagKey } from 'twenty-shared/types';

export const isAgentChatRuleAccessEnabled = ({
  featureFlagsMap,
}: {
  featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;
}): boolean =>
  featureFlagsMap[FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED] ?? false;
