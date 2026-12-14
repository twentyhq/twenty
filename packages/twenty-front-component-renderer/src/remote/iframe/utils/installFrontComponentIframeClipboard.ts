// The sandboxed frame is not granted clipboard-write, so writes go through Twenty, as in the worker
export const installFrontComponentIframeClipboard = ({
  targetNavigator,
  copyToClipboard,
}: {
  targetNavigator: Navigator;
  copyToClipboard: (text: string) => Promise<void>;
}) => {
  Object.defineProperty(targetNavigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string): Promise<void> => copyToClipboard(String(text)),
    },
  });
};
