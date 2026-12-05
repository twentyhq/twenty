import { type FrontComponentSandboxMessage } from '@/remote/sandbox/types/FrontComponentSandboxMessage';

// The parent window checks the message source, and the frame's opaque origin cannot be named as a target
export const postFrontComponentIframeMessage = (
  message: FrontComponentSandboxMessage,
) => {
  window.parent.postMessage(message, '*');
};
