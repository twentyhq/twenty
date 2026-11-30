import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { type ConditionalAvailabilityFilterOperator } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterOperator';
import { getConditionalAvailabilityFilterVariableOperators } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityFilterVariableOperators';
import { getConditionalAvailabilityWorkspaceMemberOptions } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityWorkspaceMemberOptions';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { t } from '@lingui/core/macro';
import { type ExpressionFieldNode } from 'twenty-shared/expression';
import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';
import { RelationType } from '~/generated-metadata/graphql';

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
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'avatarUrl'>[];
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
  const workspaceMemberIdField = workspaceMemberObjectMetadataItem?.fields.find(
    (fieldMetadataItem) => fieldMetadataItem.name === 'id',
  );

  const workspaceMemberOptions = [
    { value: CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID, label: t`Me` },
    ...getConditionalAvailabilityWorkspaceMemberOptions({ workspaceMembers }),
  ];

  const numberAndDateOperators: ConditionalAvailabilityFilterOperator[] = [
    'is',
    'isNot',
    'greaterThanOrEqual',
    'lessThanOrEqual',
  ];

  return objectMetadataItem.fields
    .filter((fieldMetadataItem) => fieldMetadataItem.isActive)
    .flatMap((fieldMetadataItem): ConditionalAvailabilityFilterField[] => {
      const fieldUniversalIdentifier =
        fieldMetadataItem.universalIdentifier ?? fieldMetadataItem.id;

      const field: ExpressionFieldNode = {
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier,
      };

      const filterField = {
        key: fieldUniversalIdentifier,
        field,
        type: fieldMetadataItem.type,
        objectLabelSingular: objectMetadataItem.labelSingular,
        label: fieldMetadataItem.label,
        Icon: getIcon(fieldMetadataItem.icon),
        options: [],
      };

      switch (fieldMetadataItem.type) {
        case FieldMetadataType.SELECT:
          return [
            {
              ...filterField,
              operators: ['is', 'isNot', 'isAnyOf', 'isNoneOf'],
              options: (fieldMetadataItem.options ?? []).map((option) => ({
                value: option.value,
                label: option.label,
              })),
            },
          ];
        case FieldMetadataType.RELATION: {
          const isRelationToWorkspaceMember =
            fieldMetadataItem.relation?.type === RelationType.MANY_TO_ONE &&
            fieldMetadataItem.relation.targetObjectMetadata.id ===
              workspaceMemberObjectMetadataItem?.id;

          if (
            !isRelationToWorkspaceMember ||
            !isDefined(workspaceMemberIdField)
          ) {
            return [];
          }

          return [
            {
              ...filterField,
              field: {
                type: 'FIELD',
                record: 'currentRecord',
                relationFieldUniversalIdentifier: fieldUniversalIdentifier,
                fieldUniversalIdentifier:
                  workspaceMemberIdField.universalIdentifier ??
                  workspaceMemberIdField.id,
              },
              operators: getConditionalAvailabilityFilterVariableOperators({
                variable: 'currentWorkspaceMember',
              }),
              options: workspaceMemberOptions,
            },
          ];
        }
        case FieldMetadataType.TEXT:
          return [{ ...filterField, operators: ['is', 'isNot'] }];
        case FieldMetadataType.BOOLEAN:
          return [{ ...filterField, operators: ['is'] }];
        case FieldMetadataType.NUMBER:
        case FieldMetadataType.NUMERIC:
        case FieldMetadataType.DATE:
        case FieldMetadataType.DATE_TIME:
          return [{ ...filterField, operators: numberAndDateOperators }];
        case FieldMetadataType.CURRENCY:
          return [
            {
              ...filterField,
              field: { ...field, subFieldName: 'amountMicros' },
              operators: numberAndDateOperators,
            },
          ];
        default:
          return [];
      }
    });
};
