import { render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { NavigationMenuSectionModeTransition } from '@/navigation-menu-item/display/containers/components/NavigationMenuSectionModeTransition';

const SECTION_ID = 'section-id';
const renderedHeightAtom =
  navigationMenuSectionRenderedHeightFamilyState.atomFamily(SECTION_ID);

const mockRenderedHeights = () =>
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const firstChild = this.firstElementChild;
      const height = Number(
        this.dataset.height ??
          (firstChild instanceof HTMLElement
            ? firstChild.dataset.height
            : undefined) ??
          0,
      );

      return new DOMRect(0, 0, 200, height);
    });

const renderReadSection = ({
  store,
  sectionHeight,
}: {
  store: ReturnType<typeof createStore>;
  sectionHeight: number;
}) =>
  render(
    <JotaiProvider store={store}>
      <NavigationMenuSectionModeTransition sectionId={SECTION_ID}>
        <div data-testid="section" data-height={sectionHeight} />
      </NavigationMenuSectionModeTransition>
    </JotaiProvider>,
  );

const renderEditRow = ({
  heightInReadMode,
  sectionHeight,
}: {
  heightInReadMode: number | null;
  sectionHeight: number;
}) => {
  const store = createStore();
  store.set(isLayoutCustomizationModeEnabledState.atom, true);
  store.set(renderedHeightAtom, heightInReadMode);

  render(
    <JotaiProvider store={store}>
      <div
        data-testid="row"
        data-navigation-menu-section-row
        data-height={sectionHeight + 12}
      >
        <div style={{ paddingTop: '12px' }}>
          <NavigationMenuSectionModeTransition sectionId={SECTION_ID}>
            <div data-height={sectionHeight} />
          </NavigationMenuSectionModeTransition>
        </div>
      </div>
    </JotaiProvider>,
  );

  return screen.getByTestId('row');
};

describe('NavigationMenuSectionModeTransition', () => {
  beforeEach(() => {
    mockRenderedHeights();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('remembers the section height when the sidebar switches mode', () => {
    const store = createStore();
    const { unmount } = renderReadSection({ store, sectionHeight: 120 });

    store.set(isLayoutCustomizationModeEnabledState.atom, true);
    unmount();

    expect(store.get(renderedHeightAtom)).toBe(120);
  });

  it('forgets the section height when it leaves without a mode switch', () => {
    const store = createStore();
    const { unmount } = renderReadSection({ store, sectionHeight: 120 });

    unmount();

    expect(store.get(renderedHeightAtom)).toBeNull();
  });

  it('shrinks from its customization height, then releases the section', async () => {
    const store = createStore();
    store.set(renderedHeightAtom, 150);

    renderReadSection({ store, sectionHeight: 120 });

    const container = screen.getByTestId('section').parentElement;

    expect(container).toHaveStyle({ height: '150px', overflow: 'hidden' });
    expect(store.get(renderedHeightAtom)).toBeNull();

    await waitFor(() => expect(container?.style.height).toBe(''), {
      timeout: 3000,
    });
    expect(container?.style.overflow).toBe('');
  });

  it('stays still when the height did not change', () => {
    const store = createStore();
    store.set(renderedHeightAtom, 120);

    renderReadSection({ store, sectionHeight: 120 });

    expect(screen.getByTestId('section').parentElement?.style.height).toBe('');
  });

  it('grows and fades in the row of a section that read mode did not show', async () => {
    const row = renderEditRow({ heightInReadMode: 0, sectionHeight: 28 });

    expect(row).toHaveStyle({ height: '0px', opacity: '0' });

    await waitFor(() => expect(row.style.height).toBe(''), { timeout: 3000 });
    expect(row.style.opacity).toBe('');
  });

  it('starts the row from the read height of its section plus the row spacing', () => {
    const row = renderEditRow({ heightInReadMode: 100, sectionHeight: 130 });

    expect(row).toHaveStyle({ height: '112px' });
    expect(row.style.opacity).toBe('');
  });

  it('leaves the row still when read mode left no height to start from', () => {
    const row = renderEditRow({ heightInReadMode: null, sectionHeight: 130 });

    expect(row.style.height).toBe('');
  });
});
