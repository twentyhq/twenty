import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findPageLayoutOfPart } from 'src/engine/metadata-modules/page-layout-access/utils/find-page-layout-of-part.util';

const buildMaps = <TMaps>(entities: { id: string }[]) =>
  ({
    ...createEmptyFlatEntityMaps(),
    byUniversalIdentifier: Object.fromEntries(
      entities.map((entity) => [
        entity.id,
        { ...entity, universalIdentifier: entity.id },
      ]),
    ),
    universalIdentifierById: Object.fromEntries(
      entities.map(({ id }) => [id, id]),
    ),
  }) as TMaps;

const PAGE_LAYOUT_MAPS = {
  flatPageLayoutMaps: buildMaps<AllFlatEntityMaps['flatPageLayoutMaps']>([
    { id: 'public-page' },
    { id: 'private-page' },
  ]),
  flatPageLayoutTabMaps: buildMaps<AllFlatEntityMaps['flatPageLayoutTabMaps']>([
    { id: 'public-tab', pageLayoutId: 'public-page' } as { id: string },
    { id: 'private-tab', pageLayoutId: 'private-page' } as { id: string },
  ]),
  flatPageLayoutFilterMaps: buildMaps<
    AllFlatEntityMaps['flatPageLayoutFilterMaps']
  >([{ id: 'filter', pageLayoutId: 'private-page' } as { id: string }]),
};

describe('findPageLayoutOfPart', () => {
  it.each([
    { name: 'a tab', part: { pageLayoutId: 'private-page' } },
    { name: 'a widget', part: { pageLayoutTabId: 'private-tab' } },
    { name: 'a filter binding', part: { pageLayoutFilterId: 'filter' } },
    {
      name: 'a widget moved to another page',
      part: {
        pageLayoutTabId: 'public-tab',
        overrides: { 'custom-app': { pageLayoutTabId: 'private-tab' } },
      },
    },
  ])('finds the page of $name', ({ part }) => {
    expect(findPageLayoutOfPart({ part, ...PAGE_LAYOUT_MAPS })?.id).toBe(
      'private-page',
    );
  });

  it('finds nothing when the parent is gone', () => {
    expect(
      findPageLayoutOfPart({
        part: { pageLayoutTabId: 'deleted-tab' },
        ...PAGE_LAYOUT_MAPS,
      }),
    ).toBeUndefined();
  });
});
