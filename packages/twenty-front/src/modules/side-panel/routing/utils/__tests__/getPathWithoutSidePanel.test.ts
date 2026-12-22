import { getPathWithoutSidePanel } from '@/side-panel/routing/utils/getPathWithoutSidePanel';

describe('getPathWithoutSidePanel', () => {
  it('should drop the side panel page and keep the rest of the location', () => {
    expect(
      getPathWithoutSidePanel({
        pathname: '/objects/companies',
        search: '?viewId=view-1&panel=%2Fobject%2FinboxThread%2Fnew',
        hash: '#timeline',
      }),
    ).toBe('/objects/companies?viewId=view-1#timeline');
  });

  it('should leave no query string when the side panel page was the only parameter', () => {
    expect(
      getPathWithoutSidePanel({
        pathname: '/objects/companies',
        search: '?panel=%2Fobject%2FinboxThread%2Fnew',
        hash: '',
      }),
    ).toBe('/objects/companies');
  });
});
