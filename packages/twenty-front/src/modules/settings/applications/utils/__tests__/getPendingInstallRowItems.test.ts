import { getPendingInstallRowItems } from '@/settings/applications/utils/getPendingInstallRowItems';
import { ApplicationLifecycleOperation } from '~/generated-metadata/graphql';

const SLACK_MARKETPLACE_APP = {
  id: 'slack',
  name: 'Slack',
  description: 'Your CRM, in the conversation.',
  logoUrl: 'https://example.com/slack.png',
};

describe('getPendingInstallRowItems', () => {
  it('lists apps being installed that are not installed yet', () => {
    expect(
      getPendingInstallRowItems({
        applications: [],
        lifecycleJobs: [
          {
            universalIdentifier: 'slack',
            operation: ApplicationLifecycleOperation.INSTALL,
          },
        ],
        marketplaceApps: [SLACK_MARKETPLACE_APP],
      }),
    ).toEqual([
      {
        id: 'slack',
        universalIdentifier: 'slack',
        name: 'Slack',
        description: 'Your CRM, in the conversation.',
        logoUrl: 'https://example.com/slack.png',
        link: '/settings/applications/available/slack',
      },
    ]);
  });

  it('skips installed apps, other operations and apps missing from the marketplace', () => {
    expect(
      getPendingInstallRowItems({
        applications: [{ universalIdentifier: 'slack' }],
        lifecycleJobs: [
          {
            universalIdentifier: 'slack',
            operation: ApplicationLifecycleOperation.INSTALL,
          },
          {
            universalIdentifier: 'granola',
            operation: ApplicationLifecycleOperation.UPGRADE,
          },
          {
            universalIdentifier: 'unlisted',
            operation: ApplicationLifecycleOperation.INSTALL,
          },
        ],
        marketplaceApps: [SLACK_MARKETPLACE_APP],
      }),
    ).toEqual([]);
  });
});
