import { AppPath } from 'twenty-shared/types';

import { getPaneRecordIndexObjectNamePlurals } from '@/pane-page/utils/getPaneRecordIndexObjectNamePlurals';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
  { path: '/objects/workflows' },
  { path: '/settings/objects/:objectNamePlural' },
];

describe('getPaneRecordIndexObjectNamePlurals', () => {
  it('returns the object of each pane that shows a record index page', () => {
    expect(
      getPaneRecordIndexObjectNamePlurals({
        routeObjects,
        pathname: '/objects/companies/split/objects/people',
      }),
    ).toEqual({ first: 'companies', second: 'people' });
    expect(
      getPaneRecordIndexObjectNamePlurals({
        routeObjects,
        pathname: '/object/company/1/split/objects/people',
      }),
    ).toEqual({ first: null, second: 'people' });
  });

  it('ignores routes that are not the record index route', () => {
    expect(
      getPaneRecordIndexObjectNamePlurals({
        routeObjects,
        pathname: '/objects/workflows',
      }),
    ).toEqual({ first: null, second: null });
    expect(
      getPaneRecordIndexObjectNamePlurals({
        routeObjects,
        pathname: '/settings/objects/companies',
      }),
    ).toEqual({ first: null, second: null });
  });
});
