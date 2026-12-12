import { type FrontComponentSandboxMessage } from '@/remote/sandbox/types/FrontComponentSandboxMessage';

// The parent window checks the message source, and an opaque-origin frame cannot name it as a target
export const postSandboxMessageToHostWindow = (
  message: FrontComponentSandboxMessage,
): void => {
  window.parent.postMessage(message, '*');
};
