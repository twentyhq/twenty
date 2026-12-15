import { DateAggregateOperations } from '@/object-record/record-table/constants/DateAggregateOperations';
import { createRecordTableFooterAggregatesAtom } from '@/object-record/record-table/record-table-footer/states/createRecordTableFooterAggregatesAtom';
import { viewFieldAggregateOperationState } from '@/object-record/record-table/record-table-footer/states/viewFieldAggregateOperationState';
import { createStore } from 'jotai';
import { AggregateOperations } from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

const column = ({ id, fieldName }: { id: string; fieldName: string }) => ({
  id,
  fieldMetadataItemId: getMockFieldMetadataItemOrThrow({
    objectMetadataItem: company,
    fieldName,
  }).id,
});

const operation = (viewFieldId: string) =>
  viewFieldAggregateOperationState.atomFamily({ viewFieldId });

describe('record table footer aggregates', () => {
  it('combines metrics and maps one total count back to every count column', () => {
    const store = createStore();
    const footer = createRecordTableFooterAggregatesAtom({
      visibleRecordFields: [
        column({ id: 'total', fieldName: 'employees' }),
        column({ id: 'latest', fieldName: 'createdAt' }),
        column({ id: 'firstCount', fieldName: 'name' }),
        column({ id: 'secondCount', fieldName: 'domainName' }),
      ],
      readableFields: company.fields,
      columnKindByRecordFieldId: {},
    });

    store.set(operation('total'), AggregateOperations.SUM);
    store.set(operation('latest'), AggregateOperations.MAX);
    store.set(operation('firstCount'), AggregateOperations.COUNT);
    store.set(operation('secondCount'), AggregateOperations.COUNT);

    const { recordGqlFieldsAggregate, aggregateByViewFieldId } =
      store.get(footer);

    expect(recordGqlFieldsAggregate).toEqual({
      employees: [AggregateOperations.SUM],
      createdAt: [DateAggregateOperations.LATEST],
      id: [AggregateOperations.COUNT],
    });
    expect(aggregateByViewFieldId.get('firstCount')?.fieldName).toBe('id');
    expect(aggregateByViewFieldId.get('secondCount')?.fieldName).toBe('id');

    store.set(operation('total'), AggregateOperations.AVG);
    store.set(operation('latest'), null);
    expect(store.get(footer).recordGqlFieldsAggregate).toEqual({
      employees: [AggregateOperations.AVG],
      id: [AggregateOperations.COUNT],
    });
  });

  it('skips hidden, unreadable, computed and unconfigured columns', () => {
    const store = createStore();
    const footer = createRecordTableFooterAggregatesAtom({
      visibleRecordFields: [
        column({ id: 'lookup', fieldName: 'name' }),
        column({ id: 'summary', fieldName: 'employees' }),
        column({ id: 'restricted', fieldName: 'domainName' }),
        column({ id: 'unconfigured', fieldName: 'createdAt' }),
      ],
      readableFields: company.fields.filter(
        (field) => field.name !== 'domainName',
      ),
      columnKindByRecordFieldId: {
        lookup: { kind: 'lookup' },
        summary: { kind: 'summary' },
      },
    });

    for (const id of ['lookup', 'summary', 'hidden', 'restricted']) {
      store.set(operation(id), AggregateOperations.COUNT);
    }

    expect(store.get(footer).recordGqlFieldsAggregate).toEqual({});
    expect(store.get(footer).aggregateByViewFieldId.size).toBe(0);
  });
});
