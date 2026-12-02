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

const renderSection = ({
  store,
  sectionHeight,
}: {
  store: ReturnType<typeof createStore>;
  sectionHeight: number;
}) =>
  render(
    <JotaiProvider store={store}>
      <NavigationMenuSectionModeTransition
        sectionId={SECTION_ID}
        isEditable={false}
      >
        <div data-testid="section" data-height={sectionHeight} />
      </NavigationMenuSectionModeTransition>
    </JotaiProvider>,
  );

describe('NavigationMenuSectionModeTransition', () => {
  beforeEach(() => {
    mockRenderedHeights();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('remembers the section height when the sidebar switches mode', () => {
    const store = createStore();
    const { unmount } = renderSection({ store, sectionHeight: 120 });

    store.set(isLayoutCustomizationModeEnabledState.atom, true);
    unmount();

    expect(store.get(renderedHeightAtom)).toBe(120);
  });

  it('forgets the section height when it leaves without a mode switch', () => {
    const store = createStore();
    const { unmount } = renderSection({ store, sectionHeight: 120 });

    unmount();

    expect(store.get(renderedHeightAtom)).toBeNull();
  });

  it('shrinks from its customization height, then releases the section', async () => {
    const store = createStore();
    store.set(renderedHeightAtom, 150);

    renderSection({ store, sectionHeight: 120 });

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

    renderSection({ store, sectionHeight: 120 });

    expect(screen.getByTestId('section').parentElement?.style.height).toBe('');
  });
});
