import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER_MASK =
  '<workspace-custom-application>';

export const maskWorkspaceCustomApplicationUniversalIdentifier = ({
  errors,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  errors: BaseGraphQLError[];
  workspaceCustomApplicationUniversalIdentifier: string;
}): BaseGraphQLError[] =>
  JSON.parse(
    JSON.stringify(errors)
      .split(workspaceCustomApplicationUniversalIdentifier)
      .join(WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER_MASK),
  );
