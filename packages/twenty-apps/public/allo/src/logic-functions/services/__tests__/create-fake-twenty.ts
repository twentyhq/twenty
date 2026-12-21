import { isArray, isNonEmptyString, isNumber, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';

type FakeRecord = JsonRecord & { id: string };

const QUERY_MAX_RECORDS = 200;

const COLLECTION_BY_MUTATION: Record<string, string> = {
  createCall: 'calls',
  updateCall: 'calls',
  createCallParticipants: 'callParticipants',
  updateCallParticipants: 'callParticipants',
  createCallTargets: 'callTargets',
  createCallRecording: 'callRecordings',
  updateCallRecording: 'callRecordings',
  createPerson: 'people',
  createPeople: 'people',
  updatePerson: 'people',
  updatePeople: 'people',
  createCompanies: 'companies',
  updateCompany: 'companies',
  updateCompanies: 'companies',
};

const isFakeRecord = (value: unknown): value is FakeRecord =>
  isJsonRecord(value) && isNonEmptyString(value.id);

const REGEX_SPECIAL_CHARACTERS = '[.*+?^${}()|[\\]\\\\]';

const matchesLikePattern = ({
  value,
  pattern,
  isCaseInsensitive,
}: {
  value: string;
  pattern: string;
  isCaseInsensitive: boolean;
}): boolean => {
  const source = pattern.replace(
    new RegExp(`\\\\(.)|(%)|(_)|(${REGEX_SPECIAL_CHARACTERS})`, 'g'),
    (_match, escaped, percent, underscore, special) => {
      if (isDefined(escaped)) {
        return escaped.replace(
          new RegExp(REGEX_SPECIAL_CHARACTERS, 'g'),
          '\\$&',
        );
      }

      if (isDefined(percent)) {
        return '.*';
      }

      return isDefined(underscore) ? '.' : `\\${special}`;
    },
  );

  return new RegExp(`^${source}$`, isCaseInsensitive ? 'is' : 's').test(value);
};

const matchesCondition = ({
  value,
  condition,
}: {
  value: unknown;
  condition: unknown;
}): boolean =>
  isJsonRecord(condition) &&
  Object.entries(condition).every(([key, operand]) => {
    switch (key) {
      case 'and':
        return (
          isArray(operand) &&
          operand.every((part) => matchesCondition({ value, condition: part }))
        );
      case 'or':
        return (
          isArray(operand) &&
          operand.some((part) => matchesCondition({ value, condition: part }))
        );
      case 'eq':
        return value === operand;
      case 'neq':
        return isDefined(value) && value !== operand;
      case 'gte':
        return isString(value) && isString(operand) && value >= operand;
      case 'in':
        return isArray(operand) && operand.includes(value);
      case 'like':
      case 'ilike':
        return (
          isString(operand) &&
          matchesLikePattern({
            value: isString(value) ? value : JSON.stringify(value),
            pattern: operand,
            isCaseInsensitive: key === 'ilike',
          })
        );
      case 'is':
        return operand === 'NOT_NULL' ? isDefined(value) : !isDefined(value);
      default:
        return matchesCondition({
          value: isJsonRecord(value) ? value[key] : undefined,
          condition: operand,
        });
    }
  });

const hasDeletedAtFilter = (filter: unknown): boolean =>
  isJsonRecord(filter) &&
  (isDefined(filter.deletedAt) ||
    ['and', 'or', 'not'].some((key) => {
      const parts = filter[key];

      return isArray(parts)
        ? parts.some(hasDeletedAtFilter)
        : hasDeletedAtFilter(parts);
    }));

// Like Twenty's core API: trashed records only match a filter on deletedAt
const matchesFilter = ({
  record,
  filter,
}: {
  record: FakeRecord;
  filter: unknown;
}): boolean =>
  (hasDeletedAtFilter(filter) || !isDefined(record.deletedAt)) &&
  (!isDefined(filter) ||
    matchesCondition({ value: record, condition: filter }));

export const createFakeTwenty = () => {
  const collections = new Map<string, Map<string, FakeRecord>>();
  const failure: { error: Error | null } = { error: null };
  const apiAllowance = { remaining: Number.POSITIVE_INFINITY };
  const beforeMutation = new Map<string, () => void>();

  const getCollection = (name: string): Map<string, FakeRecord> => {
    const collection = collections.get(name) ?? new Map<string, FakeRecord>();

    collections.set(name, collection);

    return collection;
  };

  const seed = ({
    collection,
    records,
  }: {
    collection: string;
    records: FakeRecord[];
  }) => {
    records.forEach((record) =>
      getCollection(collection).set(record.id, record),
    );
  };

  const list = (collection: string): FakeRecord[] => [
    ...getCollection(collection).values(),
  ];

  // Like Twenty's application API rate limit: every root field is one request
  const failIfBrokenOrThrow = (request: JsonRecord) => {
    if (isDefined(failure.error)) {
      throw failure.error;
    }

    const requestCount = Object.keys(request).length;

    if (apiAllowance.remaining < requestCount) {
      throw new Error('Too Many Requests');
    }

    apiAllowance.remaining -= requestCount;
  };

  const readConnectionOrThrow = ({
    collection,
    selection,
  }: {
    collection: string;
    selection: unknown;
  }) => {
    const parameters =
      isJsonRecord(selection) && isJsonRecord(selection.__args)
        ? selection.__args
        : {};
    const orderByField =
      isArray(parameters.orderBy) && isJsonRecord(parameters.orderBy[0])
        ? Object.keys(parameters.orderBy[0])[0]
        : undefined;
    const sortKey = (record: FakeRecord): string[] => [
      isDefined(orderByField) ? String(record[orderByField] ?? '') : '',
      record.id,
    ];
    const compareRecords = (left: FakeRecord, right: FakeRecord): number => {
      const [leftKey, rightKey] = [sortKey(left), sortKey(right)];
      const differingIndex = leftKey.findIndex(
        (part, index) => part !== rightKey[index],
      );

      if (differingIndex === -1) {
        return 0;
      }

      return leftKey[differingIndex] < rightKey[differingIndex] ? -1 : 1;
    };
    const cursorRecord = isString(parameters.after)
      ? getCollection(collection).get(parameters.after)
      : undefined;

    if (isString(parameters.after) && !isDefined(cursorRecord)) {
      throw new Error(`Unknown cursor ${parameters.after}`);
    }

    // Like Twenty's keyset cursors: ordered by orderBy then id, a page starts after the cursor even once that record no longer matches
    const matchingRecords = list(collection)
      .filter(
        (record) =>
          !isDefined(cursorRecord) || compareRecords(record, cursorRecord) > 0,
      )
      .filter((record) => matchesFilter({ record, filter: parameters.filter }))
      .sort(compareRecords);
    const pageRecords = matchingRecords.slice(
      0,
      Math.min(
        isNumber(parameters.first) ? parameters.first : QUERY_MAX_RECORDS,
        QUERY_MAX_RECORDS,
      ),
    );

    return {
      edges: pageRecords.map((record) => ({ node: record })),
      pageInfo: {
        hasNextPage: pageRecords.length < matchingRecords.length,
        endCursor: pageRecords[pageRecords.length - 1]?.id ?? null,
      },
    };
  };

  const query = async (request: JsonRecord) => {
    failIfBrokenOrThrow(request);

    return Object.fromEntries(
      Object.entries(request).map(([collection, selection]) => [
        collection,
        readConnectionOrThrow({ collection, selection }),
      ]),
    );
  };

  const writeRecordsOrThrow = ({
    mutationName,
    parameters,
  }: {
    mutationName: string;
    parameters: JsonRecord;
  }): FakeRecord | FakeRecord[] => {
    const collection = getCollection(
      COLLECTION_BY_MUTATION[mutationName] ?? mutationName,
    );

    if (mutationName.startsWith('update')) {
      const { data } = parameters;

      if (!isJsonRecord(data)) {
        throw new Error(`Cannot ${mutationName} without data`);
      }

      const updateRecord = (record: FakeRecord): FakeRecord => {
        const updatedRecord = {
          ...record,
          ...data,
          updatedAt: new Date().toISOString(),
        };

        collection.set(record.id, updatedRecord);

        return updatedRecord;
      };

      if (!isString(parameters.id)) {
        return [...collection.values()]
          .filter((record) =>
            matchesFilter({ record, filter: parameters.filter }),
          )
          .map(updateRecord);
      }

      const existingRecord = collection.get(parameters.id);

      if (!isDefined(existingRecord)) {
        throw new Error(`Cannot ${mutationName} record ${parameters.id}`);
      }

      return updateRecord(existingRecord);
    }

    const candidates = isArray(parameters.data)
      ? parameters.data
      : [parameters.data];
    const records = candidates.filter(isFakeRecord);

    if (records.length > QUERY_MAX_RECORDS) {
      throw new Error(
        `Maximum number of records to upsert is ${QUERY_MAX_RECORDS}.`,
      );
    }

    if (records.length !== candidates.length) {
      throw new Error(`Cannot ${mutationName} a record without an id`);
    }

    // Like Twenty's upsert: an existing record is merged and leaves the trash
    if (parameters.upsert === true) {
      const upsertedRecords = records.map((record) => {
        const upsertedRecord = {
          ...collection.get(record.id),
          ...record,
          deletedAt: null,
        };

        collection.set(record.id, upsertedRecord);

        return upsertedRecord;
      });

      return isArray(parameters.data) ? upsertedRecords : upsertedRecords[0];
    }

    if (records.some((record) => collection.has(record.id))) {
      throw new Error(
        `duplicate key value violates unique constraint "${mutationName.replace(/^create/, '').toLowerCase()}_pkey"`,
      );
    }

    records.forEach((record) => collection.set(record.id, record));

    return isArray(parameters.data) ? records : records[0];
  };

  const mutation = async (request: JsonRecord) => {
    failIfBrokenOrThrow(request);

    return Object.fromEntries(
      Object.entries(request).map(([mutationName, selection]) => {
        const run = beforeMutation.get(mutationName);

        beforeMutation.delete(mutationName);
        run?.();

        return [
          mutationName,
          writeRecordsOrThrow({
            mutationName,
            parameters:
              isJsonRecord(selection) && isJsonRecord(selection.__args)
                ? selection.__args
                : {},
          }),
        ];
      }),
    );
  };

  return {
    query,
    mutation,
    seed,
    list,
    setApiAllowance: (requestCount: number) => {
      apiAllowance.remaining = requestCount;
    },
    breakWith: (error: Error) => {
      failure.error = error;
    },
    runBeforeNextMutation: ({
      mutationName,
      run,
    }: {
      mutationName: string;
      run: () => void;
    }) => {
      beforeMutation.set(mutationName, run);
    },
  };
};
