import { frontComponentStorageBridges } from '@/polyfills/storage/states/frontComponentStorageBridges';
import { createStorageFromFrontComponentStorageBridge } from '@/polyfills/storage/utils/createStorageFromFrontComponentStorageBridge';

// The sandboxed frame has an opaque origin, where native storage throws, so storage persists through Twenty
export const installFrontComponentIframeStorage = (targetWindow: Window) => {
  for (const [storageType, storageBridge] of Object.entries(
    frontComponentStorageBridges,
  )) {
    Object.defineProperty(targetWindow, storageType, {
      configurable: true,
      value: createStorageFromFrontComponentStorageBridge(storageBridge),
    });
  }
};
