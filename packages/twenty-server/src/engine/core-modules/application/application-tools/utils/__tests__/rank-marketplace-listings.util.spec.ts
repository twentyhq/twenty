import { rankMarketplaceListings } from 'src/engine/core-modules/application/application-tools/utils/rank-marketplace-listings.util';

const PYLON = {
  name: 'Pylon',
  description: 'Manage support issues',
  categories: ['Productivity'],
  author: 'Pylon',
};

const LINEAR = {
  name: 'Linear',
  description: 'Manage issues',
  categories: ['Productivity'],
  author: 'Linear',
};

const LISTINGS = [PYLON, LINEAR];

describe('rankMarketplaceListings', () => {
  it.each([undefined, '', '  '])(
    'keeps every listing in order for the query %p',
    (query) => {
      expect(rankMarketplaceListings({ listings: LISTINGS, query })).toEqual(
        LISTINGS,
      );
    },
  );

  it('puts a name match first and ignores filler words', () => {
    expect(
      rankMarketplaceListings({
        listings: LISTINGS,
        query: 'LINEAR issues integration',
      }),
    ).toEqual([LINEAR, PYLON]);
  });

  it('leaves out listings that match no word', () => {
    expect(
      rankMarketplaceListings({ listings: LISTINGS, query: 'support' }),
    ).toEqual([PYLON]);
  });
});
