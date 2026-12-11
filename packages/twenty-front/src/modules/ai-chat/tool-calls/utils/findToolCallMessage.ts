import { isToolUIPart } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

export const findToolCallMessage = ({
  messages,
  toolCallId,
}: {
  messages: ExtendedUIMessage[];
  toolCallId: string;
}): ExtendedUIMessage | undefined =>
  messages.find((message) =>
    message.parts.some(
      (part) => isToolUIPart(part) && part.toolCallId === toolCallId,
    ),
  );
