import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';
import { BREAK, parse, visit } from 'graphql';

import { PROFILE_QUERY_FIELD_NAMES } from 'src/engine/core-modules/application/application-oauth/constants/profile-query-field-names.constant';

export const isProfileGraphqlRequest = ({
  method,
  body,
}: Pick<Request, 'method' | 'body'>): boolean => {
  // On GET, the GraphQL server runs the query of the URL and ignores the body
  if (method !== 'POST' || !isNonEmptyString(body?.query)) {
    return false;
  }

  let hasOnlyProfileFields = true;

  try {
    visit(parse(body.query), {
      Field: ({ name }) => {
        if (!PROFILE_QUERY_FIELD_NAMES.has(name.value)) {
          hasOnlyProfileFields = false;

          return BREAK;
        }
      },
    });
  } catch {
    return false;
  }

  return hasOnlyProfileFields;
};
