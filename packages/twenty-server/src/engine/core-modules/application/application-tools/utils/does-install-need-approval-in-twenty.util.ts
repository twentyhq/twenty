import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ApplicationToolSummary } from 'src/engine/core-modules/application/application-tools/types/application-tool-summary.type';

// An external MCP host only shows a bare identifier, not the charge or camera access
export const doesInstallNeedApprovalInTwenty = ({
  billsCredits,
  billingPrices,
  requestedCapabilities,
  requestedIframeMediaPermissions,
}: Pick<
  ApplicationToolSummary,
  | 'billsCredits'
  | 'billingPrices'
  | 'requestedCapabilities'
  | 'requestedIframeMediaPermissions'
>): boolean =>
  billsCredits ||
  isNonEmptyArray(billingPrices) ||
  isNonEmptyArray(requestedCapabilities) ||
  isNonEmptyArray(requestedIframeMediaPermissions);
