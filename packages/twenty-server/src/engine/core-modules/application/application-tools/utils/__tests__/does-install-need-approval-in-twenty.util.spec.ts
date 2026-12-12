import { doesInstallNeedApprovalInTwenty } from 'src/engine/core-modules/application/application-tools/utils/does-install-need-approval-in-twenty.util';

const FREE_APPLICATION = {
  billsCredits: false,
  billingPrices: [],
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
};

describe('doesInstallNeedApprovalInTwenty', () => {
  it('lets an MCP client install an app that charges nothing and uses no device', () => {
    expect(doesInstallNeedApprovalInTwenty(FREE_APPLICATION)).toBe(false);
  });

  it.each([
    ['bills credits', { billsCredits: true }],
    [
      'has a monthly price',
      {
        billingPrices: [
          { amountCents: 1000, currency: 'USD' as const, per: null },
        ],
      },
    ],
    ['requests a device capability', { requestedCapabilities: ['microphone'] }],
    [
      'lets an embedded site use the camera',
      {
        requestedIframeMediaPermissions: [
          { origin: 'https://meet.example', microphone: false, camera: true },
        ],
      },
    ],
  ])('requires the Twenty card when the app %s', (_title, overrides) => {
    expect(
      doesInstallNeedApprovalInTwenty({ ...FREE_APPLICATION, ...overrides }),
    ).toBe(true);
  });
});
