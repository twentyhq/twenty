import { isNonEmptyString } from '@sniptt/guards';
import { getUrlSafely } from 'twenty-shared/utils';

export const getIframeMediaApprovalKey = ({
  ownerId,
  src,
}: {
  ownerId: string;
  src: string | undefined;
}) => {
  const origin = isNonEmptyString(src) ? getUrlSafely(src)?.origin : undefined;

  return `${ownerId}|${origin ?? ''}`;
};
