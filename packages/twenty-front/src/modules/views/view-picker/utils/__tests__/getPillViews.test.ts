import { getPillViews } from '@/views/view-picker/utils/getPillViews';

const visibleViews = [
  { id: 'my-deals', isPrivate: true },
  { id: 'all', isPrivate: false },
  { id: 'my-notes', isPrivate: true },
  { id: 'pipeline', isPrivate: false },
];

const getPillViewIds = (currentViewId: string | undefined) =>
  getPillViews({ visibleViews, currentViewId }).map(({ id }) => id);

describe('getPillViews', () => {
  it('should keep shared views in order and leave private views out', () => {
    expect(getPillViewIds('pipeline')).toEqual(['all', 'pipeline']);
    expect(getPillViewIds(undefined)).toEqual(['all', 'pipeline']);
  });

  it('should add the open private view last', () => {
    expect(getPillViewIds('my-deals')).toEqual(['all', 'pipeline', 'my-deals']);
  });
});
