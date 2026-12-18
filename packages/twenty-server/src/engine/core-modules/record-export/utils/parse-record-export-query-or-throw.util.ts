import { msg } from '@lingui/core/macro';
import {
  type DocumentNode,
  type FieldNode,
  Kind,
  OperationTypeNode,
  parse,
  visit,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { GraphqlDirectExecutionException } from 'src/engine/api/graphql/direct-execution/errors/graphql-direct-execution.exception';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import {
  type ObjectRecordFilter,
  type ObjectRecordOrderBy,
} from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { applyGraphqlVariableDefaults } from 'src/engine/api/graphql/direct-execution/utils/apply-graphql-variable-defaults.util';
import { assertFindManyArgs } from 'src/engine/api/graphql/direct-execution/utils/assert-find-many-args.util';
import { type ResolverNameMapEntry } from 'src/engine/api/graphql/direct-execution/utils/build-resolver-name-map.util';
import { extractArgumentsFromAst } from 'src/engine/api/graphql/direct-execution/utils/extract-arguments-from-ast.util';
import { findOperationDefinition } from 'src/engine/api/graphql/direct-execution/utils/find-operation-definition.util';
import { graphQLBuildPartialResolveInfo } from 'src/engine/api/graphql/direct-execution/utils/graphql-build-partial-resolve-info.util';
import { graphQLExtractTopLevelFields } from 'src/engine/api/graphql/direct-execution/utils/graphql-extract-top-level-fields.util';
import { RESOLVER_METHOD_NAMES } from 'src/engine/api/graphql/workspace-resolver-builder/constants/resolver-method-names';
import { type GraphqlFieldSelection } from 'src/engine/api/graphql/workspace-resolver-builder/types/graphql-field-selection.type';
import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

// Braces are ICU syntax, so the example must stay out of the translated message text
const EXAMPLE_EXPORT_QUERY = '{ companies { edges { node { name } } } }';

const throwInvalidExportQuery = (): never => {
  throw new RecordExportException(
    `The export query must be a single findMany query, such as ${EXAMPLE_EXPORT_QUERY}.`,
    'INVALID_QUERY',
    {
      userFriendlyMessage: msg`The export query must be a single findMany query, such as ${EXAMPLE_EXPORT_QUERY}.`,
    },
  );
};

const parseDocumentOrThrow = (query: string): DocumentNode => {
  try {
    return parse(query);
  } catch {
    return throwInvalidExportQuery();
  }
};

// Fragments would be expanded before the export slot is held, and directives could change what the export reads
const assertNoFragmentsOrDirectives = (document: DocumentNode) => {
  visit(document, {
    enter: (node) => {
      if (
        node.kind === Kind.FRAGMENT_DEFINITION ||
        node.kind === Kind.FRAGMENT_SPREAD ||
        node.kind === Kind.INLINE_FRAGMENT ||
        node.kind === Kind.DIRECTIVE
      ) {
        throw new RecordExportException(
          'The export query cannot use fragments or directives.',
          'INVALID_QUERY',
          {
            userFriendlyMessage: msg`The export query cannot use fragments or directives.`,
          },
        );
      }
    },
  });
};

// Arguments and selections are only checked while they are read, as direct execution skips validation
const rethrowInvalidInputAsInvalidQuery = (error: unknown): never => {
  if (
    error instanceof GraphqlDirectExecutionException ||
    error instanceof CommonQueryRunnerException
  ) {
    throw new RecordExportException(error.message, 'INVALID_QUERY', {
      userFriendlyMessage: error.userFriendlyMessage,
    });
  }

  throw error;
};

const findVariableNames = (field: FieldNode): string[] => {
  const variableNames: string[] = [];

  visit(field, {
    Variable: (variable) => {
      variableNames.push(variable.name.value);
    },
  });

  return variableNames;
};

const findOperationOrThrow = (document: DocumentNode) => {
  try {
    return findOperationDefinition(document, undefined);
  } catch {
    return throwInvalidExportQuery();
  }
};

// Pagination arguments are ignored: an export always reads every matching record
export const parseRecordExportQueryOrThrow = ({
  query,
  variables,
  graphQLResolverNameMap,
  flatObjectMetadataMaps,
}: {
  query: string;
  variables?: Record<string, unknown>;
  graphQLResolverNameMap: Record<string, ResolverNameMapEntry>;
  flatObjectMetadataMaps: Pick<
    FlatEntityMaps<FlatObjectMetadata>,
    'byUniversalIdentifier'
  >;
}): {
  flatObjectMetadata: FlatObjectMetadata;
  filter?: ObjectRecordFilter;
  orderBy?: ObjectRecordOrderBy;
  fieldSelections: GraphqlFieldSelection[];
} => {
  const document = parseDocumentOrThrow(query);

  assertNoFragmentsOrDirectives(document);

  const operation = findOperationOrThrow(document);

  const topLevelFields = graphQLExtractTopLevelFields(document, undefined);
  const [field] = topLevelFields;
  const resolverEntry = isDefined(field)
    ? graphQLResolverNameMap[field.name.value]
    : undefined;
  const flatObjectMetadata = isDefined(resolverEntry)
    ? flatObjectMetadataMaps.byUniversalIdentifier[
        resolverEntry.objectMetadataUniversalIdentifier
      ]
    : undefined;

  if (
    operation?.operation !== OperationTypeNode.QUERY ||
    topLevelFields.length !== 1 ||
    resolverEntry?.method !== RESOLVER_METHOD_NAMES.FIND_MANY ||
    !isDefined(field) ||
    !isDefined(flatObjectMetadata)
  ) {
    return throwInvalidExportQuery();
  }

  // Direct execution skips validation, and an argument without its variable would silently drop
  const declaredVariableNames = new Set(
    operation.variableDefinitions?.map(({ variable }) => variable.name.value),
  );
  const undeclaredVariableName = findVariableNames(field).find(
    (variableName) => !declaredVariableNames.has(variableName),
  );

  if (isDefined(undeclaredVariableName)) {
    throw new RecordExportException(
      `The export query uses ${undeclaredVariableName} without declaring it.`,
      'INVALID_QUERY',
      {
        userFriendlyMessage: msg`The export query uses ${undeclaredVariableName} without declaring it.`,
      },
    );
  }

  const variableValues = applyGraphqlVariableDefaults(
    operation,
    variables ?? {},
  );
  const missingVariableName = operation.variableDefinitions
    ?.filter(({ type }) => type.kind === Kind.NON_NULL_TYPE)
    .map(({ variable }) => variable.name.value)
    .find((variableName) => !isDefined(variableValues[variableName]));

  if (isDefined(missingVariableName)) {
    throw new RecordExportException(
      `The export query needs a value for ${missingVariableName}.`,
      'INVALID_QUERY',
      {
        userFriendlyMessage: msg`The export query needs a value for ${missingVariableName}.`,
      },
    );
  }

  try {
    const args: unknown = extractArgumentsFromAst(
      field.arguments,
      variableValues,
    );

    assertFindManyArgs(args);

    return {
      flatObjectMetadata,
      filter: args.filter,
      orderBy: args.orderBy,
      fieldSelections: getGraphqlFieldSelections(
        graphQLBuildPartialResolveInfo({
          field,
          fragmentMap: new Map(),
          variableValues,
        }),
      ),
    };
  } catch (error) {
    return rethrowInvalidInputAsInvalidQuery(error);
  }
};
