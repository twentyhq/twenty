import { msg } from '@lingui/core/macro';
import {
  type DocumentNode,
  type FragmentDefinitionNode,
  type SelectionNode,
  Kind,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

type FragmentMetadata = {
  fieldsCount: number;
  depth: number;
  rootFieldNames: Set<string>;
};

type FragmentAnalysisContext = {
  fragmentMap: Map<string, FragmentDefinitionNode>;
  fragmentMetadataByName: Map<string, FragmentMetadata>;
  fragmentNamesInProgress: Set<string>;
};

type AnalysisResult = {
  requestedFieldsCount: number;
  requestedRootResolversCount: number;
  maxNestedDepth: number;
  rootResolverNames: string[];
};

const buildFragmentMap = (
  document: DocumentNode,
): Map<string, FragmentDefinitionNode> => {
  const fragmentMap = new Map<string, FragmentDefinitionNode>();

  for (const definition of document.definitions) {
    if (definition.kind === Kind.FRAGMENT_DEFINITION) {
      fragmentMap.set(definition.name.value, definition);
    }
  }

  return fragmentMap;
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
    rootFieldNames: new Set(metadata.rootFieldNames),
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
  rootFieldNames: string[];
} => {
  let fieldsCount = 0;
  let maxDepth = currentDepth;
  const rootFieldNames: string[] = [];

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
          rootFieldNames.push(selection.name.value);
        }

        if (selection.selectionSet) {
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
        if (selection.selectionSet) {
          const nestedResult = analyzeSelectionSet({
            selections: selection.selectionSet.selections,
            fragmentAnalysisContext,
            currentDepth,
          });

          fieldsCount += nestedResult.fieldsCount;
          maxDepth = Math.max(maxDepth, nestedResult.maxDepth);

          for (const name of nestedResult.rootFieldNames) {
            rootFieldNames.push(name);
          }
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

          if (currentDepth === 0) {
            for (const name of metadata.rootFieldNames) {
              rootFieldNames.push(name);
            }
          }
        }
        break;
      }
    }
  }

  return { fieldsCount, maxDepth, rootFieldNames };
};

export const analyzeGraphqlQueryComplexity = ({
  document,
  checkDuplicateRootResolvers = false,
}: {
  document: DocumentNode;
  checkDuplicateRootResolvers?: boolean;
}): AnalysisResult => {
  let requestedFieldsCount = 0;
  let requestedRootResolversCount = 0;
  let maxNestedDepth = 0;
  const rootResolverNames: string[] = [];
  const fragmentAnalysisContext: FragmentAnalysisContext = {
    fragmentMap: buildFragmentMap(document),
    fragmentMetadataByName: new Map(),
    fragmentNamesInProgress: new Set(),
  };

  for (const definition of document.definitions) {
    if (
      definition.kind === Kind.OPERATION_DEFINITION &&
      definition.selectionSet
    ) {
      const result = analyzeSelectionSet({
        selections: definition.selectionSet.selections,
        fragmentAnalysisContext,
        currentDepth: 0,
      });

      requestedFieldsCount += result.fieldsCount;
      maxNestedDepth = Math.max(maxNestedDepth, result.maxDepth);

      for (const name of result.rootFieldNames) {
        requestedRootResolversCount++;
        if (checkDuplicateRootResolvers && rootResolverNames.includes(name)) {
          throw new UserInputError(`Duplicate root resolver: "${name}"`, {
            userFriendlyMessage: msg`Duplicate root resolver found. Each root resolver can only be called once per document.`,
          });
        }
        rootResolverNames.push(name);
      }
    }
  }

  return {
    requestedFieldsCount,
    requestedRootResolversCount,
    maxNestedDepth,
    rootResolverNames,
  };
};
