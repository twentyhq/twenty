import { type GraphqlQueryComplexityLimits } from 'src/engine/core-modules/graphql/utils/validate-graphql-query-complexity-or-throw.util';

export const getWorkspaceGraphqlQueryComplexityLimits = ({
  maximumAllowedFields,
  maximumAllowedRootResolvers,
}: Pick<
  GraphqlQueryComplexityLimits,
  'maximumAllowedFields' | 'maximumAllowedRootResolvers'
>): GraphqlQueryComplexityLimits => ({
  maximumAllowedFields,
  maximumAllowedRootResolvers,
  shouldCheckDuplicateRootResolvers: true,
});
