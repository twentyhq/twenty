import { METADATA_OPERATION_BROWSER_EVENT_NAME } from '@/browser-event/constants/MetadataOperationBrowserEventName';
import { type BroadcastEntityName } from '@/browser-event/types/BroadcastEntityName';
import { type MetadataOperationBrowserEventDetail } from '@/browser-event/types/MetadataOperationBrowserEventDetail';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useListenToMetadataOperationBrowserEvent = <
  T extends Record<string, unknown>,
>({
  onMetadataOperationBrowserEvent,
  metadataName,
  skip = false,
}: {
  onMetadataOperationBrowserEvent: (
    detail: MetadataOperationBrowserEventDetail<T>,
  ) => void;
  metadataName?: BroadcastEntityName;
  skip?: boolean;
}) => {
  useEffect(() => {
    if (skip) {
      return;
    }

    const handleMetadataOperationEvent = (
      event: CustomEvent<MetadataOperationBrowserEventDetail<T>>,
    ) => {
      const detail = event.detail;

      if (isDefined(metadataName) && detail.metadataName !== metadataName) {
        return;
      }

      onMetadataOperationBrowserEvent(detail);
    };

    window.addEventListener(
      METADATA_OPERATION_BROWSER_EVENT_NAME,
      handleMetadataOperationEvent as EventListener,
    );

    return () => {
      window.removeEventListener(
        METADATA_OPERATION_BROWSER_EVENT_NAME,
        handleMetadataOperationEvent as EventListener,
      );
    };
  }, [metadataName, onMetadataOperationBrowserEvent, skip]);
};
