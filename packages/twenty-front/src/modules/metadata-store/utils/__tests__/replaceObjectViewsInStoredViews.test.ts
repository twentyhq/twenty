import { replaceObjectViewsInStoredViews } from '@/metadata-store/utils/replaceObjectViewsInStoredViews';

describe('replaceObjectViewsInStoredViews', () => {
  it('replaces the views of one object and keeps children of the others', () => {
    const { views, viewIdsKeepingChildren } = replaceObjectViewsInStoredViews({
      storedViews: [
        { id: 'company-view', objectMetadataId: 'company' },
        { id: 'stale-person-view', objectMetadataId: 'person' },
      ],
      objectMetadataId: 'person',
      objectViews: [{ id: 'person-view', objectMetadataId: 'person' }],
    });

    expect(views.map((view) => view.id)).toEqual([
      'company-view',
      'person-view',
    ]);
    expect([...viewIdsKeepingChildren]).toEqual(['company-view']);
  });
});
