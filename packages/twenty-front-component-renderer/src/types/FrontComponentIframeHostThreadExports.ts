import { type FrontComponentForwardedKeyDown } from '@/types/FrontComponentForwardedKeyDown';
import { type FrontComponentHostCommunicationApi } from '@/types/FrontComponentHostCommunicationApi';
import { type HostFetchFunction } from '@/types/HostFetchFunction';

export type FrontComponentIframeHostThreadExports =
  FrontComponentHostCommunicationApi & {
    hostFetch: HostFetchFunction;
    resizeIframe: (contentHeight: number) => Promise<void>;
    forwardKeyDown: (keyDown: FrontComponentForwardedKeyDown) => Promise<void>;
  };
