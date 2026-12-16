import { type InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type InboxAssistantParticipationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation-args.type';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';

export type InboxThreadCreationArgs = Omit<
  Parameters<InboxSharingService['createThread']>[0],
  'validateThread'
> &
  InboxAssistantParticipationArgs & {
    shouldApplyAssistantParticipation?: boolean;
    shouldValidateRecipients?: boolean;
    isReplyRequested?: boolean;
    callerAuthContext?: AgentInboxCallerAuthContext;
  };
