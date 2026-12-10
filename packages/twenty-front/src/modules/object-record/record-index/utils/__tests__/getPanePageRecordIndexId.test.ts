import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';

describe('getPanePageRecordIndexId', () => {
  it('gives each pane page its own id for the same object and view', () => {
    expect(
      getPanePageRecordIndexId({
        objectNamePlural: 'companies',
        viewId: 'view-id',
        panePageId: 'pane-page-id',
      }),
    ).toBe('companies-view-id-pane-page-id');
  });

  it('keeps the object and view id outside a pane page', () => {
    expect(
      getPanePageRecordIndexId({
        objectNamePlural: 'companies',
        viewId: 'view-id',
        panePageId: null,
      }),
    ).toBe('companies-view-id');
  });
});
