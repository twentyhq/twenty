import { findFieldMetadataItemByFieldMetadataId } from '@/object-metadata/utils/findFieldMetadataItemByFieldMetadataId';
import { getFieldLabelWithSubField } from '@/side-panel/pages/page-layout/utils/getFieldLabelWithSubField';
import { getSortLabelSuffixForFieldType } from '@/side-panel/pages/page-layout/utils/getSortLabelSuffixForFieldType';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getAggregateOperationLabel } from '@/object-record/record-board/record-board-column/utils/getAggregateOperationLabel';
import { type ExtendedAggregateOperations } from '@/object-record/record-table/types/ExtendedAggregateOperations';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
import { GraphOrderBy } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const useGraphSortOptionLabels = ({
  objectMetadataId,
}: {
  objectMetadataId: string;
}) => {
  const { t } = useLingui();
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const objectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) => objectMetadataItem.id === objectMetadataId,
  );

  const getSortOptionLabel = ({
    graphOrderBy,
    groupByFieldMetadataId,
    groupBySubFieldName,
    aggregateFieldMetadataId,
    aggregateOperation,
  }: {
    graphOrderBy: GraphOrderBy;
    groupByFieldMetadataId: string;
    groupBySubFieldName?: string;
    aggregateFieldMetadataId?: string;
    aggregateOperation?: ExtendedAggregateOperations;
  }): string => {
    const groupByField = findFieldMetadataItemByFieldMetadataId({
      fieldMetadataItems: objectMetadataItem?.fields,
      fieldMetadataId: groupByFieldMetadataId,
    });

    const fieldLabel = getFieldLabelWithSubField({
      field: groupByField,
      subFieldName: groupBySubFieldName,
      objectMetadataItems,
    });

    const aggregateField = objectMetadataItem?.fields.find(
      (fieldMetadataItem) =>
        isDefined(aggregateFieldMetadataId) &&
        fieldMetadataItem.id === aggregateFieldMetadataId,
    );

    const valueLabel =
      aggregateField?.label && isDefined(aggregateOperation)
        ? getAggregateOperationLabel(aggregateOperation)
        : t`Value`;

    const groupBySortLabelSuffix = getSortLabelSuffixForFieldType({
      fieldType: groupByField?.type,
      orderBy: graphOrderBy,
    });

    const aggregateSortLabelSuffix = getSortLabelSuffixForFieldType({
      fieldType: aggregateField?.type,
      orderBy: graphOrderBy,
    });

    switch (graphOrderBy) {
      case GraphOrderBy.FIELD_ASC:
      case GraphOrderBy.FIELD_DESC:
      case GraphOrderBy.FIELD_POSITION_ASC:
      case GraphOrderBy.FIELD_POSITION_DESC:
        return `${fieldLabel} ${groupBySortLabelSuffix}`;
      case GraphOrderBy.VALUE_ASC:
      case GraphOrderBy.VALUE_DESC:
        return `${valueLabel} ${aggregateSortLabelSuffix}`;
      case GraphOrderBy.MANUAL:
        return t`Manual`;
      default:
        assertUnreachable(graphOrderBy);
    }
  };

  return {
    getSortOptionLabel,
  };
};
