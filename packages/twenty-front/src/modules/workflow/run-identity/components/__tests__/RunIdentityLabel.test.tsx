import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { RunIdentityLabel } from '@/workflow/run-identity/components/RunIdentityLabel';
import { RunIdentityType } from '~/generated/graphql';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

describe('RunIdentityLabel', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it.each([
    [RunIdentityType.WORKSPACE_MEMBER, 'Tom', true, 'Runs as Tom'],
    [RunIdentityType.API_KEY, 'Sync', true, 'Runs as the API key Sync'],
    [RunIdentityType.APPLICATION, 'Billing', true, 'Runs as the app Billing'],
    [RunIdentityType.ROLE, 'Admin', true, 'Runs with the role Admin'],
    [
      RunIdentityType.WORKSPACE_MEMBER,
      'Tom',
      false,
      'Runs as Tom, no longer available',
    ],
    [
      RunIdentityType.WORKSPACE_MEMBER,
      null,
      false,
      'Runs as someone who is no longer available',
    ],
  ])(
    'names who a %s run acts as (%s, available: %s)',
    (type, name, isAvailable, label) => {
      render(
        <I18nProvider i18n={i18n}>
          <RunIdentityLabel runIdentity={{ type, name, isAvailable }} />
        </I18nProvider>,
      );

      expect(screen.getByText(label)).toBeVisible();
    },
  );
});
