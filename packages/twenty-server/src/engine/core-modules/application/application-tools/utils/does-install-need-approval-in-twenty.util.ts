import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ApplicationToolSummary } from 'src/engine/core-modules/application/application-tools/types/application-tool-summary.type';

// An external MCP host shows the person the tool's arguments, a bare
// identifier: they would not see a charge or a camera request they confirm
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
