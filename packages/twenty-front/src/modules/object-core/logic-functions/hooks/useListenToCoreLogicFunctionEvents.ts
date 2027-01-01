import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { useListenToMetadataOperationBrowserEvent } from '@/browser-event/hooks/useListenToMetadataOperationBrowserEvent';
import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';

type UseListenToCoreLogicFunctionEventsArgs = {
  refetch: () => void;
};

export const useListenToCoreLogicFunctionEvents = ({
  refetch,
}: UseListenToCoreLogicFunctionEventsArgs) => {
  useListenToMetadataOperationBrowserEvent({
    metadataName: 'logicFunction',
    onMetadataOperationBrowserEvent: refetch,
  });

  useListenToBrowserEvent({
    eventName: SSE_CLIENT_RECONNECTED_EVENT_NAME,
    onBrowserEvent: refetch,
  });
};
