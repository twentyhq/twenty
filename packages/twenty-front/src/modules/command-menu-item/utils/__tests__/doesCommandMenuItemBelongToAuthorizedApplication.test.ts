import { doesCommandMenuItemBelongToAuthorizedApplication } from '@/command-menu-item/utils/doesCommandMenuItemBelongToAuthorizedApplication';

describe('doesCommandMenuItemBelongToAuthorizedApplication', () => {
  const isShown = doesCommandMenuItemBelongToAuthorizedApplication(
    new Set(['exa-application-id']),
  );

  it('hides commands of an app the role does not authorize', () => {
    expect(isShown({ applicationId: 'exa-application-id' })).toBe(false);
  });

  it('shows commands of other apps and commands without an app', () => {
    expect(isShown({ applicationId: 'linkedin-application-id' })).toBe(true);
    expect(isShown({ applicationId: null })).toBe(true);
  });
});
