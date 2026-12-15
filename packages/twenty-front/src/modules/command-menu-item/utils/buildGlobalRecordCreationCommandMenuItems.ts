import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { canCreateRecordsForObjectMetadataItem } from '@/object-record/utils/canCreateRecordsForObjectMetadataItem';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  capitalize,
} from 'twenty-shared/utils';
import { CommandMenuItemAvailabilityType } from '~/generated-metadata/graphql';
import { type ObjectRecordsPermissions } from 'twenty-shared/types';

type BuildGlobalRecordCreationCommandMenuItemsParams = {
  activeObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    | 'id'
    | 'labelSingular'
    | 'icon'
    | 'isUICreatable'
    | 'isUIEditable'
    | 'isRemote'
  >[];
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
  createRecordCommand: CommandMenuItemDefinition;
  getLabel: (objectLabelSingular: string) => string;
};

export const buildGlobalRecordCreationCommandMenuItems = ({
  activeObjectMetadataItems,
  objectPermissionsByObjectMetadataId,
  createRecordCommand,
  getLabel,
}: BuildGlobalRecordCreationCommandMenuItemsParams): CommandMenuItemDefinition[] => {
  return activeObjectMetadataItems
    .filter((objectMetadataItem) => {
      const permissions = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        objectMetadataItem.id,
      );

      return (
        canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions: permissions,
          operationType: 'read',
        }) &&
        canCreateRecordsForObjectMetadataItem({
          objectMetadataItem,
          objectPermissions: permissions,
        })
      );
    })
    .map((objectMetadataItem): CommandMenuItemDefinition => {
      const objectLabelSingular = capitalize(objectMetadataItem.labelSingular);

      return {
        ...createRecordCommand,
        id: `${createRecordCommand.id}-${objectMetadataItem.id}`,
        label: getLabel(objectLabelSingular),
        icon: objectMetadataItem.icon ?? null,
        shortLabel: null,
        isPinned: false,
        hotKeys: null,
        availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
        availabilityObjectMetadataId: null,
        conditionalAvailabilityExpression: null,
        conditionalPinnedExpression: null,
        conditionalAvailability: null,
        conditionalPinned: null,
        navigationTargetObjectMetadataId: null,
        creationTargetObjectMetadataId: objectMetadataItem.id,
      };
    });
};
