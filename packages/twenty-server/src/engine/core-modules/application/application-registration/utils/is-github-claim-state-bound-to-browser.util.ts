import { isNonEmptyString } from '@sniptt/guards';

export const isGithubClaimStateBoundToBrowser = ({
  stateBrowserNonce,
  browserNonce,
}: {
  stateBrowserNonce: string | undefined;
  browserNonce: string | undefined;
}): boolean =>
  isNonEmptyString(stateBrowserNonce) && stateBrowserNonce === browserNonce;
