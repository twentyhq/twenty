import { isGithubClaimStateBoundToBrowser } from 'src/engine/core-modules/application/application-registration/utils/is-github-claim-state-bound-to-browser.util';

describe('isGithubClaimStateBoundToBrowser', () => {
  it('accepts a state carrying the nonce of the browser completing the claim', () => {
    expect(
      isGithubClaimStateBoundToBrowser({
        stateBrowserNonce: 'nonce-a',
        browserNonce: 'nonce-a',
      }),
    ).toBe(true);
  });

  it('rejects a state completed in a browser without the nonce cookie', () => {
    expect(
      isGithubClaimStateBoundToBrowser({
        stateBrowserNonce: 'nonce-a',
        browserNonce: undefined,
      }),
    ).toBe(false);
  });

  it('rejects a state started in another browser', () => {
    expect(
      isGithubClaimStateBoundToBrowser({
        stateBrowserNonce: 'nonce-a',
        browserNonce: 'nonce-b',
      }),
    ).toBe(false);
  });

  it('rejects a state that carries no nonce', () => {
    expect(
      isGithubClaimStateBoundToBrowser({
        stateBrowserNonce: undefined,
        browserNonce: undefined,
      }),
    ).toBe(false);
    expect(
      isGithubClaimStateBoundToBrowser({
        stateBrowserNonce: '',
        browserNonce: '',
      }),
    ).toBe(false);
  });
});
