import { doesItemBelongToAuthorizedApplication } from '@/applications/utils/doesItemBelongToAuthorizedApplication';

describe('doesItemBelongToAuthorizedApplication', () => {
  const isShown = doesItemBelongToAuthorizedApplication(
    new Set(['exa-application-id']),
  );

  it('hides items of an app the role does not authorize', () => {
    expect(isShown({ applicationId: 'exa-application-id' })).toBe(false);
  });

  it('shows items of other apps and items without an app', () => {
    expect(isShown({ applicationId: 'linkedin-application-id' })).toBe(true);
    expect(isShown({ applicationId: null })).toBe(true);
  });
});
