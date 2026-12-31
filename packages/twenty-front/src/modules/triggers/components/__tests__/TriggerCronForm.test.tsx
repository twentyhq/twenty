import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { TriggerCronForm } from '@/triggers/components/TriggerCronForm';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';

jest.mock('@/triggers/components/CronExpressionHelperLazy', () => ({
  CronExpressionHelperLazy: () => null,
}));

const TriggerCronFormFixture = ({ savedPattern }: { savedPattern: string }) => {
  const [editedPattern, setEditedPattern] = useState<string | undefined>();

  return (
    <I18nProvider i18n={i18n}>
      <TriggerCronForm
        settings={buildDefaultCronTriggerSettings(
          editedPattern ?? savedPattern,
        )}
        onSettingsChange={({ pattern }) => setEditedPattern(pattern)}
        isReadOnly={false}
      />
    </I18nProvider>
  );
};

describe('TriggerCronForm', () => {
  it('shows a newer saved schedule while nothing is edited', () => {
    const { rerender } = render(
      <TriggerCronFormFixture savedPattern="30 9 */2 * *" />,
    );

    expect(screen.getByDisplayValue('9')).toBeVisible();

    rerender(<TriggerCronFormFixture savedPattern="30 11 */2 * *" />);

    expect(screen.getByDisplayValue('11')).toBeVisible();
  });

  it('keeps the edited schedule and its focus when a newer one is saved', async () => {
    const { rerender } = render(
      <TriggerCronFormFixture savedPattern="30 9 */2 * *" />,
    );
    const hourInput = screen.getByDisplayValue('9');

    await userEvent.clear(hourInput);
    await userEvent.type(hourInput, '17');
    rerender(<TriggerCronFormFixture savedPattern="30 11 */2 * *" />);

    expect(screen.getByDisplayValue('17')).toHaveFocus();
  });
});
