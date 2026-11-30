import { readUIMessageStream, type UIMessageChunk } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

// Rebuilds the reply being streamed from its chunks; the saved messages replace it once the turn ends
export const createLiveMessageStream = (
  onMessage: (message: ExtendedUIMessage) => void,
) => {
  const bridge = new TransformStream<UIMessageChunk, UIMessageChunk>();
  const writer = bridge.writable.getWriter();

  void (async () => {
    try {
      for await (const message of readUIMessageStream({
        stream: bridge.readable,
      })) {
        onMessage(message as ExtendedUIMessage);
      }
    } catch {
      // A broken stream is recovered by refetching the saved messages
    }
  })();

  return {
    write: (chunk: UIMessageChunk) => {
      writer.write(chunk).catch(() => {});
    },
    close: () => {
      writer.close().catch(() => {});
    },
  };
};
