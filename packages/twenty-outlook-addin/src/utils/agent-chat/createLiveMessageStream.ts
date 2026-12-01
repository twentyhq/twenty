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
  let hasFailed = false;

  // Once the reader fails every later write rejects too, so only the first failure is reported
  const fail = (error: unknown) => {
    if (hasFailed) {
      return;
    }

    hasFailed = true;
    onError(error);
  };

  void (async () => {
    try {
      for await (const message of readUIMessageStream<ExtendedUIMessage>({
        stream: bridge.readable,
        onError: fail,
      })) {
        onMessage(message);
      }
    } catch (error) {
      fail(error);
    }
  })();

  return {
    write: (chunk: UIMessageChunk) => {
      if (!hasFailed) {
        writer.write(chunk).catch(fail);
      }
    },
    close: () => {
      if (!hasFailed) {
        writer.close().catch(fail);
      }
    },
  };
};
