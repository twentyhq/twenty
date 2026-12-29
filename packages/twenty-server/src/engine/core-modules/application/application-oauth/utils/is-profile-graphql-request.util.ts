import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';
import { BREAK, parse, visit } from 'graphql';
import { ApiPath } from 'twenty-shared/types';

import { PROFILE_QUERY_FIELD_NAMES } from 'src/engine/core-modules/application/application-oauth/constants/profile-query-field-names.constant';

export const isProfileGraphqlRequest = ({
  method,
  originalUrl,
  body,
}: Pick<Request, 'method' | 'originalUrl' | 'body'>): boolean => {
  // The core API may serve a custom object under any of these names
  if (originalUrl.split('?')[0] !== `/${ApiPath.Metadata}`) {
    return false;
  }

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
