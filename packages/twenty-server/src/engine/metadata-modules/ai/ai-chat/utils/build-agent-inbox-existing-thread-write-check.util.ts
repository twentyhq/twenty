import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';

// Any member can get a token for any installed application, so a token bound to a member
// only reaches the application's existing conversations that member can write
export const buildAgentInboxExistingThreadWriteCheck = ({
  authContext,
  assertThreadIsWritableOrThrow,
}: {
  authContext: AgentInboxCallerAuthContext;
  assertThreadIsWritableOrThrow: (args: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
  }) => Promise<void>;
}): ((threadId: string) => Promise<void>) | undefined =>
  isUserAuthContext(authContext)
    ? (threadId) => assertThreadIsWritableOrThrow({ authContext, threadId })
    : undefined;
