import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { useListenToMetadataOperationBrowserEvent } from '@/browser-event/hooks/useListenToMetadataOperationBrowserEvent';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';

export const useListenToCoreObjectEvents = ({
  metadataName,
  refetch,
}: {
  metadataName: 'logicFunction' | 'webhook';
  refetch: () => void;
}) => {
  useListenToMetadataOperationBrowserEvent({
    metadataName,
    onMetadataOperationBrowserEvent: refetch,
  });

  useListenToBrowserEvent({
    eventName: SSE_CLIENT_RECONNECTED_EVENT_NAME,
    onBrowserEvent: refetch,
  });
};
