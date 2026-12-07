import { type SearchResultItem } from '@/side-panel/pages/search/types/SearchResultItem';
import { getSidePanelSearchSuggestedResultItems } from '@/side-panel/pages/search/utils/getSidePanelSearchSuggestedResultItems';

const buildSearchResultItem = (
  recordId: string,
  objectNameSingular: string,
): SearchResultItem => ({
  id: recordId,
  recordId,
  label: recordId,
  objectNameSingular,
  objectLabel: objectNameSingular,
  avatarShape: 'circle',
});

const searchResultItems = [
  buildSearchResultItem('john-deere', 'company'),
  buildSearchResultItem('john-deere-sync', 'note'),
  buildSearchResultItem('john-doe', 'person'),
  buildSearchResultItem('john-smith', 'person'),
  buildSearchResultItem('john-wu', 'person'),
  buildSearchResultItem('john-carter', 'person'),
  buildSearchResultItem('tractor-call', 'task'),
];

const getRecordIds = (items: SearchResultItem[]) =>
  items.map((item) => item.recordId);

describe('getSidePanelSearchSuggestedResultItems', () => {
  it('suggests the five best results and leaves the rest to the object sections', () => {
    const { suggestedSearchResultItems, otherSearchResultItems } =
      getSidePanelSearchSuggestedResultItems({
        searchResultItems,
        searchInput: 'john deere',
        objectFilterNameSingular: null,
      });

    expect(getRecordIds(suggestedSearchResultItems)).toEqual([
      'john-deere',
      'john-deere-sync',
      'john-doe',
      'john-smith',
      'john-wu',
    ]);
    expect(getRecordIds(otherSearchResultItems)).toEqual([
      'john-carter',
      'tractor-call',
    ]);
  });

  it('suggests nothing when the search is empty', () => {
    const { suggestedSearchResultItems, otherSearchResultItems } =
      getSidePanelSearchSuggestedResultItems({
        searchResultItems,
        searchInput: '',
        objectFilterNameSingular: null,
      });

    expect(suggestedSearchResultItems).toEqual([]);
    expect(otherSearchResultItems).toEqual(searchResultItems);
  });

  it('suggests nothing when the search is filtered to one object', () => {
    const { suggestedSearchResultItems, otherSearchResultItems } =
      getSidePanelSearchSuggestedResultItems({
        searchResultItems,
        searchInput: 'john',
        objectFilterNameSingular: 'person',
      });

    expect(suggestedSearchResultItems).toEqual([]);
    expect(otherSearchResultItems).toEqual(searchResultItems);
  });
});
