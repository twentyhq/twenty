import { getPanePageScopedId } from '@/pane-page/utils/getPanePageScopedId';
import { isPanePageScopedId } from '@/pane-page/utils/isPanePageScopedId';

describe('isPanePageScopedId', () => {
  const panePageScopedId = getPanePageScopedId({
    id: 'companies-view-id',
    panePageId: 'pane-page-id',
  });

  it('matches the id scoped to the pane page and the ids built around it', () => {
    expect(
      isPanePageScopedId({ id: panePageScopedId, panePageId: 'pane-page-id' }),
    ).toBe(true);
    expect(
      isPanePageScopedId({
        id: `command-menu-${panePageScopedId}-row-3__record-id`,
        panePageId: 'pane-page-id',
      }),
    ).toBe(true);
  });

  it('does not match another pane page or an unscoped id', () => {
    expect(
      isPanePageScopedId({
        id: panePageScopedId,
        panePageId: 'other-pane-page-id',
      }),
    ).toBe(false);
    expect(
      isPanePageScopedId({
        id: 'companies-view-id',
        panePageId: 'pane-page-id',
      }),
    ).toBe(false);
  });
});
