import { setupI18n } from '@lingui/core';

import { generateGraphQLErrorFromError } from 'src/engine/core-modules/graphql/utils/generate-graphql-error-from-error.util';
import { UnknownException } from 'src/utils/custom-exception';

const frenchI18n = setupI18n({
  locale: 'fr-FR',
  messages: {
    'fr-FR': { refused: 'Refusé : {reason}', empty: '{name} est vide' },
  },
});

describe('generateGraphQLErrorFromError', () => {
  it('translates the reason a user message is interpolated with', () => {
    const graphqlError = generateGraphQLErrorFromError(
      new UnknownException('Refused: Budget is empty', 'REFUSED', {
        userFriendlyMessage: {
          id: 'refused',
          values: { reason: { id: 'empty', values: { name: 'Budget' } } },
        },
      }),
      frenchI18n,
    );

    expect(graphqlError.extensions.userFriendlyMessage).toBe(
      'Refusé : Budget est vide',
    );
  });

  it('falls back to a generic message', () => {
    expect(
      generateGraphQLErrorFromError(new Error('boom'), frenchI18n).extensions
        .userFriendlyMessage,
    ).toBe('An error occurred.');
  });
});
