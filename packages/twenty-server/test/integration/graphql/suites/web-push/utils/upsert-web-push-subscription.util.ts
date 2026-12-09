import { gql } from 'graphql-tag';
import { ALLOWED_ORIGIN } from 'test/integration/graphql/suites/auth/user-sessions/constants/session-origins.constants';
import { postMetadataOperationWithHeaders } from 'test/integration/graphql/suites/auth/user-sessions/utils/sign-in-with-cookie-capture.util';

export const upsertWebPushSubscription = ({
  cookieHeader,
  vapidPublicKey,
  endpoint,
}: {
  cookieHeader: string;
  vapidPublicKey: string;
  endpoint: string;
}) =>
  postMetadataOperationWithHeaders(
    {
      query: gql`
        mutation UpsertWebPushSubscription(
          $input: UpsertWebPushSubscriptionInput!
        ) {
          upsertWebPushSubscription(input: $input)
        }
      `,
      variables: {
        input: {
          endpoint,
          browserPublicKey: 'browser-public-key',
          browserAuthSecret: 'browser-auth-secret',
          vapidPublicKey,
        },
      },
    },
    { originHeader: ALLOWED_ORIGIN, cookieHeader },
  );
