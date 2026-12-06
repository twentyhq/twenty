import { Plural } from '@lingui/react/macro';

import { AgentApprovalConfirmation } from '@/ai-chat/tool-calls/components/AgentApprovalConfirmation';
import { type AiChatApprovalReviewEmail } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewEmail';

type AgentApprovalEmailConfirmationProps = {
  emails: readonly AiChatApprovalReviewEmail[];
  onConfirm: () => void;
  onCancel: () => void;
  disabled?: boolean;
};

export const AgentApprovalEmailConfirmation = ({
  emails,
  onConfirm,
  onCancel,
  disabled = false,
}: AgentApprovalEmailConfirmationProps) => (
  <AgentApprovalConfirmation
    cards={emails.map((email) => ({
      id: email.id,
      title: email.draft.subject,
      selectedCount: 1,
      skippedCount: 0,
    }))}
    selectionSummary={
      <Plural
        value={emails.length}
        one="# email selected · 0 emails skipped"
        other="# emails selected · 0 emails skipped"
      />
    }
    onConfirm={onConfirm}
    onCancel={onCancel}
    disabled={disabled}
  />
);
