import { isNonEmptyString } from '@sniptt/guards';
import { type DatabaseCrudOperation } from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';

type DatabaseCrudCall = {
  operation: DatabaseCrudOperation;
  args: Record<string, unknown>;
};

const findOnlyRecordId = (filter: unknown): string | undefined => {
  if (!isPlainObject(filter) || Object.keys(filter).join() !== 'id') {
    return undefined;
  }

  const idFilter = filter.id;

  if (!isPlainObject(idFilter) || Object.keys(idFilter).length !== 1) {
    return undefined;
  }

  if (isNonEmptyString(idFilter.eq)) {
    return idFilter.eq;
  }

  if (
    Array.isArray(idFilter.in) &&
    idFilter.in.length === 1 &&
    isNonEmptyString(idFilter.in[0])
  ) {
    return idFilter.in[0];
  }

  return undefined;
};

// Approval cards exist for single-record operations, so a call touching one record is reviewed as one
export const narrowDatabaseCrudCallToOneRecord = ({
  operation,
  args,
}: DatabaseCrudCall): DatabaseCrudCall => {
  if (
    operation === 'create_many' &&
    Array.isArray(args.records) &&
    args.records.length === 1 &&
    isPlainObject(args.records[0])
  ) {
    return { operation: 'create_one', args: args.records[0] };
  }

  const recordId =
    operation === 'delete_many' ? findOnlyRecordId(args.filter) : undefined;

  if (isNonEmptyString(recordId)) {
    return { operation: 'delete_one', args: { id: recordId } };
  }

  return { operation, args };
};
