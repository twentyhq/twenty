import { computeCampaignSendPacing } from 'src/modules/emailing/utils/compute-campaign-send-pacing.util';

describe('computeCampaignSendPacing', () => {
  it('sends a domain campaign as fast as possible when no spread is asked', () => {
    expect(
      computeCampaignSendPacing({
        sender: { emailingDomainId: 'domain-1' },
        campaignId: 'campaign-1',
        sendJobCount: 40,
      }),
    ).toBeUndefined();
  });

  it('spreads a domain campaign evenly over the chosen duration', () => {
    expect(
      computeCampaignSendPacing({
        sender: { emailingDomainId: 'domain-1' },
        campaignId: 'campaign-1',
        sendJobCount: 40,
        spreadOverMinutes: 60,
      }),
    ).toEqual({ groupKey: 'campaign:campaign-1', intervalMs: 90_000 });
  });

  it('never sends from an inbox faster than its per-minute limit', () => {
    expect(
      computeCampaignSendPacing({
        sender: { connectedAccountId: 'account-1' },
        campaignId: 'campaign-1',
        sendJobCount: 500,
      }),
    ).toEqual({ groupKey: 'campaignMailbox:account-1', intervalMs: 3_000 });
  });

  it('spreads an inbox campaign more slowly when asked, under the inbox key', () => {
    expect(
      computeCampaignSendPacing({
        sender: { connectedAccountId: 'account-1' },
        campaignId: 'campaign-1',
        sendJobCount: 100,
        spreadOverMinutes: 240,
      }),
    ).toEqual({ groupKey: 'campaignMailbox:account-1', intervalMs: 144_000 });
  });
});
