import { type ProposedToolCall } from 'twenty-shared/ai';

export const getProposedToolCallRecordTarget = (
  proposal: ProposedToolCall,
): { objectNameSingular?: string; recordId?: string } => ({
  objectNameSingular:
    'objectNameSingular' in proposal ? proposal.objectNameSingular : undefined,
  recordId: 'recordId' in proposal ? proposal.recordId : undefined,
});
