import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ComponentProps } from 'react';

import { EmailBodyViewControls } from '@/activities/emails/editor/components/EmailBodyViewControls';

const renderControls = ({
  view = 'edit',
  editView = 'code',
  isWideLayout = false,
  readonly = false,
}: Partial<
  Pick<
    ComponentProps<typeof EmailBodyViewControls>,
    'view' | 'editView' | 'isWideLayout' | 'readonly'
  >
>) =>
  render(
    <I18nProvider i18n={i18n}>
      <EmailBodyViewControls
        view={view}
        onViewChange={jest.fn()}
        device="desktop"
        onDeviceChange={jest.fn()}
        editView={editView}
        isWideLayout={isWideLayout}
        readonly={readonly}
      />
    </I18nProvider>,
  );

describe('EmailBodyViewControls', () => {
  it('offers only code and preview in a narrow editor, with no device choice', () => {
    renderControls({ view: 'preview' });

    expect(screen.getByRole('radio', { name: 'Code' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
    expect(
      screen.queryByRole('radio', { name: 'Side by side' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('radiogroup', { name: 'Preview device' }),
    ).not.toBeInTheDocument();
  });

  it('offers side by side and devices in a wide editor once a preview shows', () => {
    renderControls({ view: 'split', isWideLayout: true, editView: 'rich' });

    expect(screen.getByRole('radio', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Side by side' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Desktop' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Mobile' })).toBeInTheDocument();
  });

  it('hides the device choice while only the editor shows', () => {
    renderControls({ view: 'edit', isWideLayout: true });

    expect(
      screen.queryByRole('radiogroup', { name: 'Preview device' }),
    ).not.toBeInTheDocument();
  });

  it('keeps only the device choice when read-only', () => {
    renderControls({ readonly: true, isWideLayout: true });

    expect(
      screen.queryByRole('radiogroup', { name: 'Email view' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Mobile' })).toBeInTheDocument();
  });
});
