import { msg } from '@lingui/core/macro';
import { type DocumentNode, Kind } from 'graphql';
import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';
import { type Plugin } from 'graphql-yoga';
import { isDefined } from 'twenty-shared/utils';

import { captureExecutedRootResolvers } from 'src/engine/api/graphql/utils/capture-executed-root-resolvers.util';
import { extractTopLevelFieldsSafely } from 'src/engine/api/graphql/utils/extract-top-level-fields-safely.util';
import { analyzeGraphqlQueryComplexity } from 'src/engine/core-modules/graphql/utils/analyze-graphql-query-complexity.util';
import { assertRequestedFieldsCountOrThrow } from 'src/engine/core-modules/graphql/utils/assert-requested-fields-count-or-throw.util';
import { countRootResolversOrThrow } from 'src/engine/core-modules/graphql/utils/count-root-resolvers-or-throw.util';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const useValidateGraphqlQueryComplexity = ({
  maximumAllowedFields,
  maximumAllowedRootResolvers,
  maximumAllowedNestedFields,
  checkDuplicateRootResolvers = false,
}: {
  maximumAllowedFields?: number;
  maximumAllowedRootResolvers?: number;
  maximumAllowedNestedFields?: number;
  checkDuplicateRootResolvers?: boolean;
}): Plugin => ({
  onParse: ({ context }) => {
    return ({ result }) => {
      if (!result || !('kind' in result) || result.kind !== Kind.DOCUMENT) {
        return;
      }

      const document = result as DocumentNode;

      captureExecutedRootResolvers({
        request: extractRequest(context),
        topLevelFields: extractTopLevelFieldsSafely(
          document,
          extractOperationName(context),
        ),
      });

      const analysis = analyzeGraphqlQueryComplexity({ document });

      if (
        isDefined(maximumAllowedNestedFields) &&
        analysis.maxNestedDepth > maximumAllowedNestedFields
      ) {
        throw new UserInputError(
          `Query too complex - Too many nested fields requested: ${analysis.maxNestedDepth} - Maximum allowed nested fields: ${maximumAllowedNestedFields}`,
        );
      }

      assertRequestedFieldsCountOrThrow({
        requestedFieldsCount: analysis.requestedFieldsCount,
        maximumAllowedFields,
      });

      const requestedRootResolversCount = countRootResolversOrThrow({
        document,
        shouldCheckDuplicateRootResolvers: checkDuplicateRootResolvers,
      });

      if (
        isDefined(maximumAllowedRootResolvers) &&
        requestedRootResolversCount > maximumAllowedRootResolvers
      ) {
        throw new UserInputError(
          `Query too complex - Too many root resolvers requested: ${requestedRootResolversCount} - Maximum allowed root resolvers: ${maximumAllowedRootResolvers}`,
          {
            userFriendlyMessage: msg`The request is too complex to process. Please try reducing the amount of requested root resolvers.`,
          },
        );
      }
    };
  },
});

const extractRequest = (context: unknown): Request | undefined =>
  (context as { req?: Request } | undefined)?.req;

const extractOperationName = (context: unknown): string | undefined => {
  const typedContext = context as
    | {
        params?: { operationName?: unknown };
        req?: { body?: { operationName?: unknown } };
      }
    | undefined;

  const fromParams = typedContext?.params?.operationName;

  if (isNonEmptyString(fromParams)) {
    return fromParams;
  }

  const fromBody = typedContext?.req?.body?.operationName;

  return isNonEmptyString(fromBody) ? fromBody : undefined;
};
