import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type WorkflowManualTriggerSettings } from '@/workflow/types/Workflow';
import { COMMAND_MENU_DEFAULT_ICON } from '@/workflow/workflow-trigger/constants/CommandMenuDefaultIcon';

export const getManualTriggerDefaultSettings = ({
  availabilityType,
  activeNonSystemObjectMetadataItems,
  icon,
  isPinned,
}: {
  availabilityType: 'GLOBAL' | 'SINGLE_RECORD' | 'BULK_RECORDS';
  activeNonSystemObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular'
  >[];
  icon?: string;
  isPinned?: boolean;
}): WorkflowManualTriggerSettings => {
  const commonSettings = {
    outputSchema: {},
    icon: icon || COMMAND_MENU_DEFAULT_ICON,
    isPinned: isPinned || false,
  };

  if (availabilityType === 'GLOBAL') {
    return {
      ...commonSettings,
      objectType: undefined,
      availability: { type: 'GLOBAL', locations: undefined },
    };
  }

  const objectNameSingular = activeNonSystemObjectMetadataItems[0].nameSingular;

  return {
    ...commonSettings,
    objectType: objectNameSingular,
    availability: { type: availabilityType, objectNameSingular },
  };
};
