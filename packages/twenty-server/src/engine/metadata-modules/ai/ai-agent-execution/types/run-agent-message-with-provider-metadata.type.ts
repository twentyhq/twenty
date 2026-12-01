import { type ProviderMetadata } from 'ai';
import { type RunAgentMessage } from 'twenty-shared/application';

export type RunAgentMessageWithProviderMetadata = RunAgentMessage & {
  providerMetadata?: ProviderMetadata;
};
