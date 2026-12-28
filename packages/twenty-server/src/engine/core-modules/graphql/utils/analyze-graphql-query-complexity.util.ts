import { msg } from '@lingui/core/macro';
import {
  type DocumentNode,
  type FragmentDefinitionNode,
  type OperationDefinitionNode,
  type SelectionNode,
  Kind,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { graphQLBuildFragmentMap } from 'src/engine/core-modules/graphql/utils/graphql-build-fragment-map.util';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

type FragmentMetadata = {
  fieldsCount: number;
  depth: number;
};

type FragmentAnalysisContext = {
  fragmentMap: Map<string, FragmentDefinitionNode>;
  fragmentMetadataByName: Map<string, FragmentMetadata>;
  fragmentNamesInProgress: Set<string>;
};

type AnalysisResult = {
  requestedFieldsCount: number;
  maxNestedDepth: number;
};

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
      `Query too complex - Fragment cycle detected: "${fragmentName}"`,
      {
        userFriendlyMessage: msg`The request is too complex to process. Please try reducing the amount of requested fields.`,
      },
    );
  }

  fragmentNamesInProgress.add(fragmentName);

  const metadata = analyzeSelectionSet({
    selections: fragment.selectionSet.selections,
    fragmentAnalysisContext,
    currentDepth: 0,
  });

  fragmentNamesInProgress.delete(fragmentName);

  const result: FragmentMetadata = {
    fieldsCount: metadata.fieldsCount,
    depth: metadata.maxDepth,
  };

  fragmentMetadataByName.set(fragmentName, result);

  return result;
};

const analyzeSelectionSet = ({
  selections,
  fragmentAnalysisContext,
  currentDepth,
}: {
  selections: readonly SelectionNode[];
  fragmentAnalysisContext: FragmentAnalysisContext;
  currentDepth: number;
}): {
  fieldsCount: number;
  maxDepth: number;
} => {
  let fieldsCount = 0;
  let maxDepth = currentDepth;

  for (const selection of selections) {
    switch (selection.kind) {
      case Kind.FIELD: {
        if (selection.name.value.startsWith('__')) {
          continue;
        }

        fieldsCount++;
        const fieldDepth = currentDepth + 1;

        maxDepth = Math.max(maxDepth, fieldDepth);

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
        if (isDefined(selection.selectionSet)) {
          const nestedResult = analyzeSelectionSet({
            selections: selection.selectionSet.selections,
            fragmentAnalysisContext,
            currentDepth,
          });

          fieldsCount += nestedResult.fieldsCount;
          maxDepth = Math.max(maxDepth, nestedResult.maxDepth);
        }
        break;
      }

      case Kind.FRAGMENT_SPREAD: {
        const fragmentName = selection.name.value;
        const metadata = resolveFragmentMetadata({
          fragmentName,
          fragmentAnalysisContext,
        });

        if (isDefined(metadata)) {
          fieldsCount += metadata.fieldsCount;
          maxDepth = Math.max(maxDepth, currentDepth + metadata.depth);
        }
        break;
      }
    }
  }

  return { fieldsCount, maxDepth };
};

export const analyzeGraphqlQueryComplexity = ({
  document,
  operations = document.definitions.filter(
    (definition) => definition.kind === Kind.OPERATION_DEFINITION,
  ),
}: {
  document: DocumentNode;
  operations?: OperationDefinitionNode[];
}): AnalysisResult => {
  let requestedFieldsCount = 0;
  let maxNestedDepth = 0;
  const fragmentAnalysisContext: FragmentAnalysisContext = {
    fragmentMap: graphQLBuildFragmentMap(document),
    fragmentMetadataByName: new Map(),
    fragmentNamesInProgress: new Set(),
  };

  for (const operation of operations) {
    const result = analyzeSelectionSet({
      selections: operation.selectionSet.selections,
      fragmentAnalysisContext,
      currentDepth: 0,
    });

    requestedFieldsCount += result.fieldsCount;
    maxNestedDepth = Math.max(maxNestedDepth, result.maxDepth);
  }

  return { requestedFieldsCount, maxNestedDepth };
};
