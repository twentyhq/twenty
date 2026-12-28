import { type ProposedToolCall } from 'twenty-shared/ai';

import { type RecordMutationScope } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-record-mutation-scope.util';

export type ResolvedToolCallProposal = ProposedToolCall & {
  recordScope?: RecordMutationScope;
};

export type ProposedToolCallResolution =
  | { proposal: ResolvedToolCallProposal }
  | { error: string };
