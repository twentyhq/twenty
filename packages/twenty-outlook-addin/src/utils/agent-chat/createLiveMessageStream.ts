import { readUIMessageStream, type UIMessageChunk } from 'ai';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

export const createLiveMessageStream = ({
  onMessage,
  onError,
}: {
  onMessage: (message: ExtendedUIMessage) => void;
  onError: (error: unknown) => void;
}) => {
  const bridge = new TransformStream<UIMessageChunk, UIMessageChunk>();
  const writer = bridge.writable.getWriter();

  void (async () => {
    try {
      for await (const message of readUIMessageStream<ExtendedUIMessage>({
        stream: bridge.readable,
        onError,
      })) {
        onMessage(message);
      }
    } catch (error) {
      onError(error);
    }
  })();

  return {
    write: (chunk: UIMessageChunk) => {
      writer.write(chunk).catch(onError);
    },
    close: () => {
      writer.close().catch(onError);
    },
  };
};
