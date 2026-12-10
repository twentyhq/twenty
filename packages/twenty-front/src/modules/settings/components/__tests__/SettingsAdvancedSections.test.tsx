import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SettingsAdvancedSections } from '@/settings/components/SettingsAdvancedSections';

const renderAdvancedSections = (sectionLabels: string[]) =>
  render(
    <SettingsAdvancedSections sectionLabels={sectionLabels}>
      <input aria-label="API name" />
      <p>Global search</p>
    </SettingsAdvancedSections>,
  );

describe('SettingsAdvancedSections', () => {
  beforeAll(() => {
    Element.prototype.animate = jest.fn(() => ({
      cancel: jest.fn(),
      finished: Promise.resolve(),
    })) as unknown as Element['animate'];
    Element.prototype.getAnimations = jest.fn(() => []);
  });

  it('names the hidden sections and shows none of them', () => {
    renderAdvancedSections(['API names', 'Search']);

    expect(
      screen.getByRole('button', { name: /Show advanced settings/ }),
    ).toHaveTextContent('API names, Search');
    expect(screen.getByLabelText('API name')).not.toBeVisible();
    expect(screen.getByText('Global search')).not.toBeVisible();
  });

  it('counts the section names that do not fit in the hint', () => {
    renderAdvancedSections(['API names', 'Translations', 'Search', 'Indexes']);

    expect(
      screen.getByRole('button', { name: /Show advanced settings/ }),
    ).toHaveTextContent('API names, Translations, Search +1');
  });

  it('shows every section at once and hides them again', async () => {
    const user = userEvent.setup();

    renderAdvancedSections(['API names', 'Search']);

    await user.click(
      screen.getByRole('button', { name: /Show advanced settings/ }),
    );

    expect(screen.getByLabelText('API name')).toBeVisible();
    expect(screen.getByText('Global search')).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Hide advanced settings' }),
    );

    await waitFor(() =>
      expect(screen.getByText('Global search')).not.toBeVisible(),
    );
  });
});
