import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFieldColumnKind } from '@/object-record/record-column-scope/types/RecordFieldColumnKind';
import { canAggregateRecordFieldColumn } from '@/object-record/record-column-scope/utils/canAggregateRecordFieldColumn';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { viewFieldAggregateOperationState } from '@/object-record/record-table/record-table-footer/states/viewFieldAggregateOperationState';
import { type ExtendedAggregateOperations } from '@/object-record/record-table/types/ExtendedAggregateOperations';
import { convertAggregateOperationToExtendedAggregateOperation } from '@/object-record/utils/convertAggregateOperationToExtendedAggregateOperation';
import { atom } from 'jotai';
import { FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION } from 'twenty-shared/constants';
import { findById, isDefined } from 'twenty-shared/utils';
import { AggregateOperations } from '~/generated-metadata/graphql';

type FooterAggregate = {
  aggregateFieldMetadataItem: FieldMetadataItem;
  aggregateOperation: ExtendedAggregateOperations;
  fieldName: string;
};

export const createRecordTableFooterAggregatesAtom = ({
  visibleRecordFields,
  readableFields,
  columnKindByRecordFieldId,
}: {
  visibleRecordFields: Pick<RecordField, 'id' | 'fieldMetadataItemId'>[];
  readableFields: FieldMetadataItem[];
  columnKindByRecordFieldId: Record<
    string,
    Pick<RecordFieldColumnKind, 'kind'>
  >;
}) =>
  atom((get) => {
    const operationsByFieldName = new Map<
      string,
      ExtendedAggregateOperations[]
    >();
    const aggregateByViewFieldId = new Map<string, FooterAggregate>();

    for (const {
      id: viewFieldId,
      fieldMetadataItemId,
    } of visibleRecordFields) {
      const kind = columnKindByRecordFieldId[viewFieldId]?.kind;

      if (!canAggregateRecordFieldColumn(kind)) {
        continue;
      }

      const operation = get(
        viewFieldAggregateOperationState.atomFamily({ viewFieldId }),
      );

      if (!isDefined(operation)) {
        continue;
      }

      const aggregateFieldMetadataItem = readableFields.find(
        findById(fieldMetadataItemId),
      );

      if (!isDefined(aggregateFieldMetadataItem)) {
        continue;
      }

      const aggregateOperation =
        operation === AggregateOperations.MIN ||
        operation === AggregateOperations.MAX
          ? convertAggregateOperationToExtendedAggregateOperation(
              operation,
              aggregateFieldMetadataItem.type,
            )
          : operation;

      const fieldName =
        aggregateOperation === AggregateOperations.COUNT
          ? FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION
          : aggregateFieldMetadataItem.name;

      const operations = operationsByFieldName.get(fieldName) ?? [];

      if (!operations.includes(aggregateOperation)) {
        operations.push(aggregateOperation);
        operationsByFieldName.set(fieldName, operations);
      }

      aggregateByViewFieldId.set(viewFieldId, {
        aggregateFieldMetadataItem,
        aggregateOperation,
        fieldName,
      });
    }

    return {
      recordGqlFieldsAggregate: Object.fromEntries(operationsByFieldName),
      aggregateByViewFieldId,
    };
  });
