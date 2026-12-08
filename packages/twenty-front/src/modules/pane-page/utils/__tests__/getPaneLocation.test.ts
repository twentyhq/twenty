import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/app/routing/split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';

describe('getPaneLocation', () => {
  it('returns the whole location when there is no split', () => {
    const location = {
      pathname: '/objects/companies',
      search: '?viewId=list-view',
      hash: '',
    };

    expect(getPaneLocation({ location, panePosition: 'second' })).toBe(
      location,
    );
  });

  it('returns the own path and search of each pane on a split URL', () => {
    const location = {
      pathname: '/objects/companies/split/object/person/1',
      search: `?viewId=list-view&${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX}viewId=record-view`,
      hash: '',
    };

    expect(getPaneLocation({ location, panePosition: 'first' })).toMatchObject({
      pathname: '/objects/companies',
      search: '?viewId=list-view',
    });
    expect(getPaneLocation({ location, panePosition: 'second' })).toMatchObject(
      {
        pathname: '/object/person/1',
        search: '?viewId=record-view',
      },
    );
  });
});
