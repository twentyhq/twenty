import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';

import { EmailsDisplay } from '@/ui/field/display/components/EmailsDisplay';

describe('EmailsDisplay', () => {
  it('lays out each email by its own direction', () => {
    render(
      <I18nProvider i18n={i18n}>
        <div dir="rtl">
          <EmailsDisplay
            value={{
              primaryEmail: 'john.levi@globex.co.il',
              additionalEmails: ['dana@acme-solutions.co.il'],
            }}
          />
        </div>
      </I18nProvider>,
    );

    expect(
      screen.getByRole('link', { name: 'john.levi@globex.co.il' }),
    ).toHaveAttribute('dir', 'auto');
    expect(
      screen.getByRole('link', { name: 'dana@acme-solutions.co.il' }),
    ).toHaveAttribute('dir', 'auto');
  });

  it('marks each email with the icon of its category', () => {
    render(
      <I18nProvider i18n={i18n}>
        <EmailsDisplay
          value={{
            primaryEmail: 'john@acme.com',
            additionalEmails: ['john@home.org', 'john@other.org'],
            categories: {
              'john@acme.com': 'WORK',
              'john@home.org': 'PERSONAL',
            },
          }}
          categories={[
            {
              id: '1',
              label: 'Work',
              value: 'WORK',
              icon: 'IconBriefcase',
              position: 0,
            },
            {
              id: '2',
              label: 'Personal',
              value: 'PERSONAL',
              icon: 'IconUser',
              position: 1,
            },
          ]}
        />
      </I18nProvider>,
    );

    expect(
      screen.getByRole('link', { name: 'Work john@acme.com' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Personal john@home.org' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'john@other.org' }),
    ).toBeInTheDocument();
  });
});
