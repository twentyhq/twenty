import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { getConditionalAvailabilityWorkspaceMemberOptions } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityWorkspaceMemberOptions';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';
import { t } from '@lingui/core/macro';
import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

export const getConditionalAvailabilityRecordFilterFields = ({
  objectMetadataId,
  objectMetadataItems,
  workspaceMembers,
  getIcon,
}: {
  objectMetadataId: string | null | undefined;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular' | 'labelSingular' | 'fields'
  >[];
  workspaceMembers: Pick<
    PartialWorkspaceMember,
    'id' | 'name' | 'userEmail' | 'avatarUrl'
  >[];
  getIcon: (iconKey?: string | null) => IconComponent;
}): ConditionalAvailabilityFilterField[] => {
  const objectMetadataItem = objectMetadataItems.find(
    (candidate) => candidate.id === objectMetadataId,
  );

  if (!isDefined(objectMetadataItem)) {
    return [];
  }

  const workspaceMemberObjectMetadataItem = objectMetadataItems.find(
    (candidate) =>
      candidate.nameSingular === StandardObjectNameSingular.WorkspaceMember,
  );

  const workspaceMemberOptions = [
    { value: CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID, label: t`Me` },
    ...getConditionalAvailabilityWorkspaceMemberOptions({ workspaceMembers }),
  ];

  const fieldDescriptors = buildValidationRuleFieldDescriptors({
    objectMetadataItem,
    objectMetadataItems,
  });

  return objectMetadataItem.fields.flatMap(
    (fieldMetadataItem): ConditionalAvailabilityFilterField[] => {
      const fieldDescriptor = fieldDescriptors.find(
        ({ name }) => name === fieldMetadataItem.name,
      );

      if (!isDefined(fieldDescriptor)) {
        return [];
      }

      const filterField = {
        key: fieldDescriptor.universalIdentifier,
        variable: 'currentRecord' as const,
        sectionLabel: objectMetadataItem.labelSingular,
        label: fieldMetadataItem.label,
        Icon: getIcon(fieldMetadataItem.icon),
      };

      switch (fieldMetadataItem.type) {
        case FieldMetadataType.SELECT:
          return [
            {
              ...filterField,
              field: {
                type: 'FIELD',
                record: 'currentRecord',
                fieldUniversalIdentifier: fieldDescriptor.universalIdentifier,
              },
              options: (fieldMetadataItem.options ?? []).map((option) => ({
                value: option.value,
                label: option.label,
              })),
            },
          ];
        case FieldMetadataType.RELATION: {
          const isRelationToWorkspaceMember =
            fieldMetadataItem.relation?.targetObjectMetadata.id ===
            workspaceMemberObjectMetadataItem?.id;
          const workspaceMemberIdFieldDescriptor =
            fieldDescriptor.relationTargetFields?.find(
              ({ name }) => name === 'id',
            );

          if (
            !isRelationToWorkspaceMember ||
            !isDefined(workspaceMemberIdFieldDescriptor)
          ) {
            return [];
          }

          return [
            {
              ...filterField,
              field: {
                type: 'FIELD',
                record: 'currentRecord',
                relationFieldUniversalIdentifier:
                  fieldDescriptor.universalIdentifier,
                fieldUniversalIdentifier:
                  workspaceMemberIdFieldDescriptor.universalIdentifier,
              },
              options: workspaceMemberOptions,
            },
          ];
        }
        default:
          return [];
      }
    },
  );
};
