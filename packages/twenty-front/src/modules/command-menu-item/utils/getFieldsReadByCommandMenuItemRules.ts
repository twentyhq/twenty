import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { listConditionalEvaluationNodes } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemFieldsFragment } from '~/generated-metadata/graphql';

export const getFieldsReadByCommandMenuItemRules = ({
  commandMenuItems,
  objectMetadataItem,
}: {
  commandMenuItems: Pick<
    CommandMenuItemFieldsFragment,
    'availabilityObjectMetadataId' | 'conditionalAvailability'
  >[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>;
}): FieldMetadataItem[] => {
  const readFieldUniversalIdentifiers = new Set(
    commandMenuItems
      .filter(
        ({ availabilityObjectMetadataId, conditionalAvailability }) =>
          availabilityObjectMetadataId === objectMetadataItem.id &&
          isDefined(conditionalAvailability),
      )
      .flatMap(({ conditionalAvailability }) =>
        listConditionalEvaluationNodes({ node: conditionalAvailability }),
      )
      .flatMap((node) =>
        node.type === 'FIELD' && node.record === 'currentRecord'
          ? [
              node.relationFieldUniversalIdentifier ??
                node.fieldUniversalIdentifier,
            ]
          : [],
      ),
  );

  return objectMetadataItem.fields.filter((field) =>
    readFieldUniversalIdentifiers.has(field.universalIdentifier ?? field.id),
  );
};
