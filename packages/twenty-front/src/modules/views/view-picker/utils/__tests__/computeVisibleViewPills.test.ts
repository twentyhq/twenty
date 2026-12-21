import { computeVisibleViewPills } from '@/views/view-picker/utils/computeVisibleViewPills';

const visibleViews = [
  { id: 'workspace-1', isPrivate: false },
  { id: 'private-1', isPrivate: true },
  { id: 'workspace-2', isPrivate: false },
  { id: 'private-2', isPrivate: true },
];

const getPillIds = (currentViewId: string, overflowingViewIds: string[] = []) =>
  computeVisibleViewPills({
    visibleViews,
    currentViewId,
    overflowingViewIds: new Set(overflowingViewIds),
  }).map(({ id }) => id);

describe('computeVisibleViewPills', () => {
  it('should leave private views in All views', () => {
    expect(getPillIds('workspace-1')).toEqual(['workspace-1', 'workspace-2']);
  });

  it('should add the open private view as the last pill', () => {
    expect(getPillIds('private-1')).toEqual([
      'workspace-1',
      'workspace-2',
      'private-1',
    ]);
  });

  it('should keep the open view when its pill overflows', () => {
    expect(getPillIds('workspace-2', ['workspace-2'])).toEqual([
      'workspace-1',
      'workspace-2',
    ]);
  });

  it('should hide the other pills that overflow', () => {
    expect(getPillIds('workspace-1', ['workspace-2'])).toEqual(['workspace-1']);
  });
});
