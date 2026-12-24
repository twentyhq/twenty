import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type AllStandardObjectFieldName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-field-name.type';
import { type AllStandardObjectIndexName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-index-name.type';
import {
  type CreateStandardIndexArgs,
  createStandardIndexFlatMetadata,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/index/create-standard-index-flat-metadata.util';

type StandardTargetObjectName =
  | 'inboxThreadTarget'
  | 'calendarEventTarget'
  | 'callTarget'
  | 'messageThreadTarget'
  | 'noteTarget'
  | 'taskTarget';

type TargetIndexNames<T extends StandardTargetObjectName> = {
  parentIdIndex: AllStandardObjectIndexName<T>;
  personIdIndex: AllStandardObjectIndexName<T>;
  companyIdIndex: AllStandardObjectIndexName<T>;
  opportunityIdIndex: AllStandardObjectIndexName<T>;
  personUniqueIndex: AllStandardObjectIndexName<T>;
  companyUniqueIndex: AllStandardObjectIndexName<T>;
  opportunityUniqueIndex: AllStandardObjectIndexName<T>;
};

type TargetFieldNames<T extends StandardTargetObjectName> = {
  parent: AllStandardObjectFieldName<T>;
  person: AllStandardObjectFieldName<T>;
  company: AllStandardObjectFieldName<T>;
  opportunity: AllStandardObjectFieldName<T>;
};

type BuiltTargetIndexes = {
  parentIdIndex: FlatIndexMetadata;
  personIdIndex: FlatIndexMetadata;
  companyIdIndex: FlatIndexMetadata;
  opportunityIdIndex: FlatIndexMetadata;
  personUniqueIndex: FlatIndexMetadata;
  companyUniqueIndex: FlatIndexMetadata;
  opportunityUniqueIndex: FlatIndexMetadata;
};

export const buildStandardTargetFlatIndexMetadatas = <
  T extends StandardTargetObjectName,
>({
  args,
  fieldNames,
  indexNames,
}: {
  args: Omit<CreateStandardIndexArgs<T>, 'context'>;
  fieldNames: TargetFieldNames<T>;
  indexNames: TargetIndexNames<T>;
}): BuiltTargetIndexes => {
  // A row sets a single target, so indexing the NULL ones only adds writes.
  const buildTargetIsSetWhereClause = (
    targetFieldName: AllStandardObjectFieldName<T>,
  ) =>
    `"${computeMorphOrRelationFieldJoinColumnName({ name: targetFieldName.toString() })}" IS NOT NULL`;

  const personIsSetWhereClause = buildTargetIsSetWhereClause(fieldNames.person);
  const companyIsSetWhereClause = buildTargetIsSetWhereClause(
    fieldNames.company,
  );
  const opportunityIsSetWhereClause = buildTargetIsSetWhereClause(
    fieldNames.opportunity,
  );

  return {
    parentIdIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.parentIdIndex,
        relatedFieldNames: [fieldNames.parent],
      },
    }),
    personIdIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.personIdIndex,
        relatedFieldNames: [fieldNames.person],
        indexWhereClause: personIsSetWhereClause,
      },
    }),
    companyIdIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.companyIdIndex,
        relatedFieldNames: [fieldNames.company],
        indexWhereClause: companyIsSetWhereClause,
      },
    }),
    opportunityIdIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.opportunityIdIndex,
        relatedFieldNames: [fieldNames.opportunity],
        indexWhereClause: opportunityIsSetWhereClause,
      },
    }),
    personUniqueIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.personUniqueIndex,
        relatedFieldNames: [fieldNames.parent, fieldNames.person],
        isUnique: true,
        indexWhereClause: `"deletedAt" IS NULL AND ${personIsSetWhereClause}`,
      },
    }),
    companyUniqueIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.companyUniqueIndex,
        relatedFieldNames: [fieldNames.parent, fieldNames.company],
        isUnique: true,
        indexWhereClause: `"deletedAt" IS NULL AND ${companyIsSetWhereClause}`,
      },
    }),
    opportunityUniqueIndex: createStandardIndexFlatMetadata({
      ...args,
      context: {
        indexName: indexNames.opportunityUniqueIndex,
        relatedFieldNames: [fieldNames.parent, fieldNames.opportunity],
        isUnique: true,
        indexWhereClause: `"deletedAt" IS NULL AND ${opportunityIsSetWhereClause}`,
      },
    }),
  };
};
