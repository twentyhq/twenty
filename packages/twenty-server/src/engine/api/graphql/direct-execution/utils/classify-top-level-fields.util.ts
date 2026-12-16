import { type FieldNode } from 'graphql';

import { isIntrospectionTopLevelField } from 'src/engine/api/graphql/direct-execution/utils/is-introspection-top-level-field.util';

type TopLevelFieldsClassification = {
  hasIntrospectionFields: boolean;
  hasWorkspaceFields: boolean;
  hasCoreFields: boolean;
};

export const classifyTopLevelFields = (
  topLevelFields: FieldNode[],
  workspaceResolverNames: Set<string>,
): TopLevelFieldsClassification => {
  let hasIntrospectionFields = false;
  let hasWorkspaceFields = false;
  let hasCoreFields = false;

  for (const field of topLevelFields) {
    if (isIntrospectionTopLevelField(field)) {
      hasIntrospectionFields = true;
    } else if (workspaceResolverNames.has(field.name.value)) {
      hasWorkspaceFields = true;
    } else {
      hasCoreFields = true;
    }
  }

  return { hasIntrospectionFields, hasWorkspaceFields, hasCoreFields };
};
