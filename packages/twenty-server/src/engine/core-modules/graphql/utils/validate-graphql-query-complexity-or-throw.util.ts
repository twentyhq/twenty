import { msg } from '@lingui/core/macro';
import {
  type DocumentNode,
  type FragmentDefinitionNode,
  type SelectionNode,
  Kind,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { graphQLBuildFragmentMap } from 'src/engine/api/graphql/utils/graphql-build-fragment-map.util';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export type GraphqlQueryComplexityLimits = {
  maximumAllowedFields?: number;
  maximumAllowedRootResolvers?: number;
  maximumAllowedNestedFields?: number;
  shouldCheckDuplicateRootResolvers?: boolean;
};

type FragmentMetadata = {
  fieldsCount: number;
  depth: number;
  rootFieldCountByName: Map<string, number>;
};

type FragmentAnalysisContext = {
  fragmentMap: Map<string, FragmentDefinitionNode>;
  fragmentMetadataByName: Map<string, FragmentMetadata>;
  fragmentNamesInProgress: Set<string>;
};

type SelectionSetAnalysis = {
  fieldsCount: number;
  maxDepth: number;
  rootFieldCountByName: Map<string, number>;
};

type DocumentAnalysis = {
  requestedFieldsCount: number;
  requestedRootResolversCount: number;
  maxNestedDepth: number;
};

export const validateGraphqlQueryComplexityOrThrow = ({
  document,
  limits: {
    maximumAllowedFields,
    maximumAllowedRootResolvers,
    maximumAllowedNestedFields,
    shouldCheckDuplicateRootResolvers = false,
  },
}: {
  document: DocumentNode;
  limits: GraphqlQueryComplexityLimits;
}): void => {
  const analysis = analyzeDocument({
    document,
    fragmentAnalysisContext: {
      fragmentMap: graphQLBuildFragmentMap(document),
      fragmentMetadataByName: new Map(),
      fragmentNamesInProgress: new Set(),
    },
    shouldCheckDuplicateRootResolvers,
  });

  if (
    isDefined(maximumAllowedNestedFields) &&
    analysis.maxNestedDepth > maximumAllowedNestedFields
  ) {
    throw new UserInputError(
      `Query too complex - Too many nested fields requested: ${analysis.maxNestedDepth} - Maximum allowed nested fields: ${maximumAllowedNestedFields}`,
    );
  }

  if (
    isDefined(maximumAllowedFields) &&
    analysis.requestedFieldsCount > maximumAllowedFields
  ) {
    throw new UserInputError(
      `Query too complex - Too many fields requested: ${analysis.requestedFieldsCount} - Maximum allowed fields: ${maximumAllowedFields}`,
      {
        userFriendlyMessage: msg`The request is too complex to process. Please try reducing the amount of requested fields.`,
      },
    );
  }

  if (
    isDefined(maximumAllowedRootResolvers) &&
    analysis.requestedRootResolversCount > maximumAllowedRootResolvers
  ) {
    throw new UserInputError(
      `Query too complex - Too many root resolvers requested: ${analysis.requestedRootResolversCount} - Maximum allowed root resolvers: ${maximumAllowedRootResolvers}`,
      {
        userFriendlyMessage: msg`The request is too complex to process. Please try reducing the amount of requested root resolvers.`,
      },
    );
  }
};

// Cached per document so repeated spreads cost nothing, keeping analysis linear
const resolveFragmentMetadata = ({
  fragmentName,
  fragmentAnalysisContext,
}: {
  fragmentName: string;
  fragmentAnalysisContext: FragmentAnalysisContext;
}): FragmentMetadata | undefined => {
  const { fragmentMap, fragmentMetadataByName, fragmentNamesInProgress } =
    fragmentAnalysisContext;

  const cachedMetadata = fragmentMetadataByName.get(fragmentName);

  if (isDefined(cachedMetadata)) {
    return cachedMetadata;
  }

  const fragment = fragmentMap.get(fragmentName);

  if (!isDefined(fragment)) {
    return undefined;
  }

  if (fragmentNamesInProgress.has(fragmentName)) {
    throw new UserInputError(
      `Cannot spread fragment "${fragmentName}" within itself`,
    );
  }

  fragmentNamesInProgress.add(fragmentName);

  const analysis = analyzeSelectionSet({
    selections: fragment.selectionSet.selections,
    fragmentAnalysisContext,
    currentDepth: 0,
  });

  fragmentNamesInProgress.delete(fragmentName);

  const metadata: FragmentMetadata = {
    fieldsCount: analysis.fieldsCount,
    depth: analysis.maxDepth,
    rootFieldCountByName: analysis.rootFieldCountByName,
  };

  fragmentMetadataByName.set(fragmentName, metadata);

  return metadata;
};

const analyzeSelectionSet = ({
  selections,
  fragmentAnalysisContext,
  currentDepth,
}: {
  selections: readonly SelectionNode[];
  fragmentAnalysisContext: FragmentAnalysisContext;
  currentDepth: number;
}): SelectionSetAnalysis => {
  let fieldsCount = 0;
  let maxDepth = currentDepth;
  const rootFieldCountByName = new Map<string, number>();

  for (const selection of selections) {
    switch (selection.kind) {
      case Kind.FIELD: {
        if (selection.name.value.startsWith('__')) {
          continue;
        }

        fieldsCount++;
        const fieldDepth = currentDepth + 1;

        maxDepth = Math.max(maxDepth, fieldDepth);

        if (currentDepth === 0) {
          addRootFieldCounts(rootFieldCountByName, [[selection.name.value, 1]]);
        }

        if (isDefined(selection.selectionSet)) {
          const nestedResult = analyzeSelectionSet({
            selections: selection.selectionSet.selections,
            fragmentAnalysisContext,
            currentDepth: fieldDepth,
          });

          fieldsCount += nestedResult.fieldsCount;
          maxDepth = Math.max(maxDepth, nestedResult.maxDepth);
        }
        break;
      }

      case Kind.INLINE_FRAGMENT: {
        const nestedResult = analyzeSelectionSet({
          selections: selection.selectionSet.selections,
          fragmentAnalysisContext,
          currentDepth,
        });

        fieldsCount += nestedResult.fieldsCount;
        maxDepth = Math.max(maxDepth, nestedResult.maxDepth);
        addRootFieldCounts(
          rootFieldCountByName,
          nestedResult.rootFieldCountByName,
        );
        break;
      }

      case Kind.FRAGMENT_SPREAD: {
        const metadata = resolveFragmentMetadata({
          fragmentName: selection.name.value,
          fragmentAnalysisContext,
        });

        if (isDefined(metadata)) {
          fieldsCount += metadata.fieldsCount;
          maxDepth = Math.max(maxDepth, currentDepth + metadata.depth);

          if (currentDepth === 0) {
            addRootFieldCounts(
              rootFieldCountByName,
              metadata.rootFieldCountByName,
            );
          }
        }
        break;
      }
    }
  }

  return { fieldsCount, maxDepth, rootFieldCountByName };
};

// Counts instead of name lists: repeated fragment spreads would otherwise grow the list exponentially
const addRootFieldCounts = (
  target: Map<string, number>,
  source: Iterable<[string, number]>,
) => {
  for (const [name, count] of source) {
    target.set(name, (target.get(name) ?? 0) + count);
  }
};

const analyzeDocument = ({
  document,
  fragmentAnalysisContext,
  shouldCheckDuplicateRootResolvers,
}: {
  document: DocumentNode;
  fragmentAnalysisContext: FragmentAnalysisContext;
  shouldCheckDuplicateRootResolvers: boolean;
}): DocumentAnalysis => {
  let requestedFieldsCount = 0;
  let requestedRootResolversCount = 0;
  let maxNestedDepth = 0;
  const rootResolverNames = new Set<string>();

  for (const definition of document.definitions) {
    if (definition.kind !== Kind.OPERATION_DEFINITION) {
      continue;
    }

    const result = analyzeSelectionSet({
      selections: definition.selectionSet.selections,
      fragmentAnalysisContext,
      currentDepth: 0,
    });

    requestedFieldsCount += result.fieldsCount;
    maxNestedDepth = Math.max(maxNestedDepth, result.maxDepth);

    for (const [name, count] of result.rootFieldCountByName) {
      requestedRootResolversCount += count;

      if (
        shouldCheckDuplicateRootResolvers &&
        (count > 1 || rootResolverNames.has(name))
      ) {
        throw new UserInputError(`Duplicate root resolver: "${name}"`, {
          userFriendlyMessage: msg`Duplicate root resolver found. Each root resolver can only be called once per document.`,
        });
      }

      rootResolverNames.add(name);
    }
  }

  return { requestedFieldsCount, requestedRootResolversCount, maxNestedDepth };
};
