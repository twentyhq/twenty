/* @license Enterprise */

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { MetadataSharingEntitlementService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing-entitlement.service';
import { RecordShareExceptionCode } from 'src/engine/permissions/record-share/record-share.exception';

const WORKSPACE_ID = 'workspace-id';

describe('MetadataSharingEntitlementService', () => {
  const getWorkspaceEntitlementValue = jest.fn();
  const service = new MetadataSharingEntitlementService({
    getWorkspaceEntitlementValue,
  } as unknown as BillingSubscriptionService);

  it('accepts a workspace whose plan includes sharing', async () => {
    getWorkspaceEntitlementValue.mockResolvedValue(true);

    await expect(
      service.assertCanShareMetadataOrThrow(WORKSPACE_ID),
    ).resolves.toBeUndefined();
    expect(getWorkspaceEntitlementValue).toHaveBeenCalledWith(
      WORKSPACE_ID,
      BillingEntitlementKey.RECORD_SHARING,
    );
  });

  it('refuses a workspace whose plan does not include sharing', async () => {
    getWorkspaceEntitlementValue.mockResolvedValue(false);

    await expect(
      service.assertCanShareMetadataOrThrow(WORKSPACE_ID),
    ).rejects.toMatchObject({
      code: RecordShareExceptionCode.SHARING_NOT_ENTITLED,
    });
  });
});
