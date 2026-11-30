import { type ProviderMetadata } from 'ai';
import { type RunAgentMessage } from 'twenty-shared/application';

export type AgentRunPromptMessage = RunAgentMessage & {
  providerMetadata?: ProviderMetadata;
};
