import { type IframeMediaPermission } from 'twenty-shared/types';

export const removeIframeMediaApprovalsForOrigin = ({
  approvals,
  origin,
}: {
  approvals: Record<string, IframeMediaPermission>;
  origin: string;
}): Record<string, IframeMediaPermission> =>
  Object.fromEntries(
    Object.entries(approvals).filter(
      ([, approval]) => approval.origin !== origin,
    ),
  );
