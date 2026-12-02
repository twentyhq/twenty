import { render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { navigationMenuSectionRenderedHeightFamilyState } from '@/navigation-menu-item/common/states/navigationMenuSectionRenderedHeightFamilyState';
import { NavigationMenuSectionRowEntrance } from '@/navigation-menu-item/edit/components/NavigationMenuSectionRowEntrance';

const SECTION_ID = 'section-id';
const renderedHeightAtom =
  navigationMenuSectionRenderedHeightFamilyState.atomFamily(SECTION_ID);

const renderRow = ({
  heightInReadMode,
  rowHeight,
}: {
  heightInReadMode: number | null;
  rowHeight: number;
}) => {
  const store = createStore();
  store.set(renderedHeightAtom, heightInReadMode);

  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 200, rowHeight));

  render(
    <JotaiProvider store={store}>
      <NavigationMenuSectionRowEntrance sectionId={SECTION_ID}>
        <div data-testid="row" style={{ paddingTop: '12px' }} />
      </NavigationMenuSectionRowEntrance>
    </JotaiProvider>,
  );

  return screen.getByTestId('row').parentElement;
};

describe('NavigationMenuSectionRowEntrance', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('grows and fades in a section that read mode did not show', async () => {
    const container = renderRow({ heightInReadMode: 0, rowHeight: 40 });

    expect(container).toHaveStyle({ height: '0px', opacity: '0' });

    await waitFor(() => expect(container?.style.height).toBe(''), {
      timeout: 3000,
    });
    expect(container?.style.opacity).toBe('');
  });

  it('starts from the height the section had in read mode plus its row spacing', () => {
    const container = renderRow({ heightInReadMode: 100, rowHeight: 142 });

    expect(container).toHaveStyle({ height: '112px' });
    expect(container?.style.opacity).toBe('');
  });

  it('stays still when read mode left no height to start from', () => {
    const container = renderRow({ heightInReadMode: null, rowHeight: 142 });

    expect(container?.style.height).toBe('');
  });
});
