import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type View } from '@/views/types/View';
import { AllViewsListContent } from '@/views/all-views/components/AllViewsListContent';
import { messages as enMessages } from '~/locales/generated/en';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

i18n.load({ en: enMessages });
i18n.activate('en');

const mockChangeView = jest.fn();
const mockCloseDropdown = jest.fn();
const mockAddView = jest.fn();

const mockViews = [
  { id: 'all', name: 'All Companies', isPrivate: false },
  { id: 'churn', name: 'Churn risk', isPrivate: false, applicationId: 'app' },
  { id: 'mine', name: 'Équipe', isPrivate: true },
] as View[];

jest.mock('@/views/view-picker/hooks/useViewPickerVisibleViews', () => ({
  useViewPickerVisibleViews: () => ({
    currentView: mockViews[0],
    visibleViews: mockViews,
  }),
}));

jest.mock('@/views/hooks/useChangeView', () => ({
  useChangeView: () => ({ changeView: mockChangeView }),
}));

jest.mock('@/ui/layout/dropdown/hooks/useCloseDropdown', () => ({
  useCloseDropdown: () => ({ closeDropdown: mockCloseDropdown }),
}));

jest.mock('@/views/view-settings/hooks/useAddView', () => ({
  useAddView: () => ({ addView: mockAddView }),
}));

jest.mock('@/views/view-settings/hooks/useDeleteView', () => ({
  useDeleteView: () => ({ deleteView: jest.fn() }),
}));

jest.mock('@/views/view-settings/hooks/useOpenViewSettings', () => ({
  useOpenViewSettings: () => ({ openViewSettings: jest.fn() }),
}));

jest.mock('@/views/view-settings/hooks/useReorderViews', () => ({
  useReorderViews: () => ({ reorderViews: jest.fn() }),
}));

jest.mock(
  '@/views/view-settings/hooks/useEnterLayoutCustomizationModeOnViews',
  () => ({
    useEnterLayoutCustomizationModeOnViews: () => ({
      enterLayoutCustomizationModeOnViews: jest.fn(),
    }),
  }),
);

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => true,
}));

jest.mock('@/views/all-views/components/AllViewsRow', () => ({
  AllViewsRow: ({ view }: { view: View }) => <p>{view.name}</p>,
}));

const renderList = () => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    installedApplications: [
      {
        ...mockCurrentWorkspace.installedApplications[0],
        id: 'app',
        universalIdentifier: 'app',
      },
    ],
  });

  render(
    <JotaiProvider store={store}>
      <I18nProvider i18n={i18n}>
        <AllViewsListContent />
      </I18nProvider>
    </JotaiProvider>,
  );
};

const getSections = () =>
  screen.queryAllByRole('group').map((section) => ({
    label: section.getAttribute('aria-label'),
    views: within(section)
      .getAllByRole('paragraph')
      .map(({ textContent }) => textContent),
  }));

describe('AllViewsListContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should list private views first, then workspace and app views', () => {
    renderList();

    expect(getSections()).toEqual([
      { label: 'Private', views: ['Équipe'] },
      { label: 'Workspace', views: ['All Companies'] },
      { label: 'Apps', views: ['Churn risk'] },
    ]);
  });

  it('should open the first matching view on Enter', async () => {
    renderList();

    await userEvent.type(
      screen.getByPlaceholderText('Search views'),
      'equipe{Enter}',
    );

    expect(getSections()).toEqual([{ label: 'Private', views: ['Équipe'] }]);
    expect(mockChangeView).toHaveBeenCalledWith('mine');
    expect(mockCloseDropdown).toHaveBeenCalled();
  });

  it('should ignore Enter when nothing is typed', async () => {
    renderList();

    await userEvent.type(
      screen.getByPlaceholderText('Search views'),
      '{Enter}',
    );

    expect(mockChangeView).not.toHaveBeenCalled();
  });

  it('should say when no view matches, and add the typed name on Enter', async () => {
    renderList();

    await userEvent.type(
      screen.getByPlaceholderText('Search views'),
      'pipeline{Enter}',
    );

    expect(screen.getByText('No view found')).toBeInTheDocument();
    expect(mockChangeView).not.toHaveBeenCalled();
    expect(mockAddView).toHaveBeenCalledWith('pipeline');
  });
});
