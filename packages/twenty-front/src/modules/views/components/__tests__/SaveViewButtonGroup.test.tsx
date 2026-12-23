import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { SaveViewButtonGroup } from '@/views/components/SaveViewButtonGroup';
import { messages as enMessages } from '~/locales/generated/en';

i18n.load({ en: enMessages });
i18n.activate('en');

const mockCurrentView = jest.fn();
const mockCapabilities = jest.fn();
const mockSave = jest.fn();
const mockSaveAsNewView = jest.fn();
const mockEditWithFilters = jest.fn();
const mockOpenViewSettings = jest.fn();

jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({ recordIndexId: 'record-index' }),
}));

jest.mock('@/views/hooks/useGetCurrentViewOnly', () => ({
  useGetCurrentViewOnly: () => ({ currentView: mockCurrentView() }),
}));

jest.mock('@/views/hooks/useGetViewCapabilities', () => ({
  useGetViewCapabilities: () => ({ getViewCapabilities: mockCapabilities }),
}));

jest.mock('@/views/hooks/useSaveCurrentViewFiltersAndSorts', () => ({
  useSaveCurrentViewFiltersAndSorts: () => ({
    saveCurrentViewFilterAndSorts: mockSave,
    saveCurrentViewAsNewView: mockSaveAsNewView,
    editCurrentViewWithFiltersAndSorts: mockEditWithFilters,
  }),
}));

jest.mock('@/views/view-settings/hooks/useOpenViewSettings', () => ({
  useOpenViewSettings: () => ({ openViewSettings: mockOpenViewSettings }),
}));

const PRIVATE_VIEW = { canEdit: true, editSurface: 'sidePanel' };
const WORKSPACE_VIEW = { canEdit: true, editSurface: 'layoutCustomization' };
const READ_ONLY_VIEW = { canEdit: false, editSurface: 'layoutCustomization' };

const renderButtons = ({
  capabilities,
  isLayoutCustomizationModeEnabled = false,
  viewKey = null,
}: {
  capabilities: { canEdit: boolean; editSurface: string };
  isLayoutCustomizationModeEnabled?: boolean;
  viewKey?: string | null;
}) => {
  mockCurrentView.mockReturnValue({ id: 'view', key: viewKey });
  mockCapabilities.mockReturnValue(capabilities);

  const store = createStore();
  store.set(
    isLayoutCustomizationModeEnabledState.atom,
    isLayoutCustomizationModeEnabled,
  );

  render(
    <I18nProvider i18n={i18n}>
      <JotaiProvider store={store}>
        <SaveViewButtonGroup />
      </JotaiProvider>
    </I18nProvider>,
  );
};

const getButtonNames = () =>
  screen
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? button.textContent);

const openOptions = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Save options' }));

  return (await screen.findAllByRole('menuitem')).map(
    ({ textContent }) => textContent,
  );
};

describe('SaveViewButtonGroup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSaveAsNewView.mockResolvedValue(undefined);
  });

  it('saves a private view in place and offers a copy or its panel', async () => {
    renderButtons({ capabilities: PRIVATE_VIEW });

    await userEvent.click(screen.getByRole('button', { name: 'Save view' }));
    expect(mockSave).toHaveBeenCalledTimes(1);

    expect(await openOptions()).toEqual(['Save as new view', 'Edit view']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit view' }));
    expect(mockOpenViewSettings).toHaveBeenCalledWith('view');
    expect(mockEditWithFilters).not.toHaveBeenCalled();
  });

  it('copies a workspace view or carries the changes into its edition', async () => {
    renderButtons({ capabilities: WORKSPACE_VIEW });

    await userEvent.click(
      screen.getByRole('button', { name: 'Save as new view' }),
    );
    expect(mockSaveAsNewView).toHaveBeenCalledTimes(1);

    expect(await openOptions()).toEqual(['Edit view']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit view' }));
    expect(mockEditWithFilters).toHaveBeenCalledTimes(1);
    expect(mockOpenViewSettings).not.toHaveBeenCalled();
  });

  it('creates a single copy when the button is clicked twice', async () => {
    let endSave = () => {};
    mockSaveAsNewView.mockReturnValue(
      new Promise<void>((resolve) => {
        endSave = resolve;
      }),
    );
    renderButtons({ capabilities: WORKSPACE_VIEW });

    const button = screen.getByRole('button', { name: 'Save as new view' });
    await userEvent.dblClick(button);
    expect(mockSaveAsNewView).toHaveBeenCalledTimes(1);

    endSave();
    await waitFor(() => expect(button).toBeEnabled());
  });

  it.each([
    {
      title: 'a workspace view in layout customization',
      props: {
        capabilities: WORKSPACE_VIEW,
        isLayoutCustomizationModeEnabled: true,
      },
      buttonNames: ['Save to view'],
    },
    {
      title: 'a view the user cannot edit',
      props: { capabilities: READ_ONLY_VIEW },
      buttonNames: ['Save as new view'],
    },
    {
      title: 'the default view of the object',
      props: { capabilities: WORKSPACE_VIEW, viewKey: 'INDEX' },
      buttonNames: ['Save as new view'],
    },
  ])('shows a single button on $title', ({ props, buttonNames }) => {
    renderButtons(props);

    expect(getButtonNames()).toEqual(buttonNames);
  });
});
