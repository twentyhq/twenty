import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useAppEvents } from '@/triggers/hooks/useAppEvents';
import { type TriggerSettings } from '@/triggers/types/TriggerSettings';
import { buildTriggerSamplePayload } from '@/triggers/utils/buildTriggerSamplePayload';

export const useBuildTriggerSamplePayload = () => {
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const { appEvents } = useAppEvents();

  return {
    buildTriggerSamplePayload: (settings: TriggerSettings) =>
      buildTriggerSamplePayload({ settings, objectMetadataItems, appEvents }),
  };
};
