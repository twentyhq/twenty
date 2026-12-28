import { msg } from '@lingui/core/macro';
import {
  type DocumentNode,
  type FragmentDefinitionNode,
  type SelectionNode,
  Kind,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { graphQLBuildFragmentMap } from 'src/engine/core-modules/graphql/utils/graphql-build-fragment-map.util';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

type FragmentVisit = {
  fieldNames: Set<string>;
  fragmentNames: Set<string>;
};

const visitRootFieldNames = ({
  selections,
  fragmentMap,
  onRootFieldName,
  fragmentVisit,
}: {
  selections: readonly SelectionNode[];
  fragmentMap: Map<string, FragmentDefinitionNode>;
  onRootFieldName: (name: string) => void;
  fragmentVisit?: FragmentVisit;
}): void => {
  for (const selection of selections) {
    if (selection.kind === Kind.FIELD) {
      const name = selection.name.value;

      if (name.startsWith('__') || fragmentVisit?.fieldNames.has(name)) {
        continue;
      }

      fragmentVisit?.fieldNames.add(name);
      onRootFieldName(name);
      continue;
    }

    if (selection.kind === Kind.INLINE_FRAGMENT) {
      visitRootFieldNames({
        selections: selection.selectionSet.selections,
        fragmentMap,
        onRootFieldName,
        fragmentVisit,
      });
      continue;
    }

    const fragmentName = selection.name.value;
    const fragment = fragmentMap.get(fragmentName);
    const currentFragmentVisit = fragmentVisit ?? {
      fieldNames: new Set(),
      fragmentNames: new Set(),
    };

    if (
      !isDefined(fragment) ||
      currentFragmentVisit.fragmentNames.has(fragmentName)
    ) {
      continue;
    }

    currentFragmentVisit.fragmentNames.add(fragmentName);
    visitRootFieldNames({
      selections: fragment.selectionSet.selections,
      fragmentMap,
      onRootFieldName,
      fragmentVisit: currentFragmentVisit,
    });
  }
};

export const countRootResolversOrThrow = ({
  document,
  shouldCheckDuplicateRootResolvers,
}: {
  document: DocumentNode;
  shouldCheckDuplicateRootResolvers: boolean;
}): number => {
  const fragmentMap = graphQLBuildFragmentMap(document);
  const rootResolverNames = new Set<string>();
  let rootResolversCount = 0;

  for (const definition of document.definitions) {
    if (definition.kind !== Kind.OPERATION_DEFINITION) {
      continue;
    }

    visitRootFieldNames({
      selections: definition.selectionSet.selections,
      fragmentMap,
      onRootFieldName: (name) => {
        if (shouldCheckDuplicateRootResolvers && rootResolverNames.has(name)) {
          throw new UserInputError(`Duplicate root resolver: "${name}"`, {
            userFriendlyMessage: msg`Duplicate root resolver found. Each root resolver can only be called once per document.`,
          });
        }

        rootResolverNames.add(name);
        rootResolversCount++;
      },
    });
  }

  return rootResolversCount;
};
