import { groupMarketplaceAppsByCategory } from '~/pages/settings/applications/utils/groupMarketplaceAppsByCategory';

const SLACK = { name: 'Slack', categories: ['Talk to Twenty'] };
const TELEGRAM = {
  name: 'Telegram',
  categories: ['Messaging channels', 'Talk to Twenty'],
};
const UNKNOWN = { name: 'Unknown', categories: ['Not a category yet'] };

describe('groupMarketplaceAppsByCategory', () => {
  it('should repeat an app in each of its categories and skip empty ones', () => {
    expect(groupMarketplaceAppsByCategory([TELEGRAM, SLACK])).toEqual([
      { category: 'Talk to Twenty', marketplaceApps: [TELEGRAM, SLACK] },
      { category: 'Messaging channels', marketplaceApps: [TELEGRAM] },
    ]);
  });

  it('should keep an app without a known category under Other', () => {
    expect(groupMarketplaceAppsByCategory([UNKNOWN])).toEqual([
      { category: 'Other', marketplaceApps: [UNKNOWN] },
    ]);
  });
});
