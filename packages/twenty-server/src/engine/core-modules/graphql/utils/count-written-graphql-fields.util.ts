import {
  type DocumentNode,
  type FragmentDefinitionNode,
  type OperationDefinitionNode,
  visit,
} from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { graphQLBuildFragmentMap } from 'src/engine/core-modules/graphql/utils/graphql-build-fragment-map.util';

export const countWrittenGraphqlFields = ({
  document,
  operation,
}: {
  document: DocumentNode;
  operation: OperationDefinitionNode;
}): number => {
  const fragmentMap = graphQLBuildFragmentMap(document);
  const reachedDefinitions = new Set<
    OperationDefinitionNode | FragmentDefinitionNode
  >([operation]);
  let writtenFieldsCount = 0;

  for (const definition of reachedDefinitions) {
    visit(definition, {
      Field: ({ name }) => {
        if (name.value.startsWith('__')) {
          return false;
        }

        writtenFieldsCount++;

        return undefined;
      },
      FragmentSpread: ({ name }) => {
        const fragment = fragmentMap.get(name.value);

        if (isDefined(fragment)) {
          reachedDefinitions.add(fragment);
        }
      },
    });
  }

  return writtenFieldsCount;
};
