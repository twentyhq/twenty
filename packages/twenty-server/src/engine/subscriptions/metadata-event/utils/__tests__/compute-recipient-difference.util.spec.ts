import { computeRecipientDifference } from 'src/engine/subscriptions/metadata-event/utils/compute-recipient-difference.util';

describe('computeRecipientDifference', () => {
  it('returns nobody when the entity stays shared with everyone', () => {
    expect(
      computeRecipientDifference({
        recipients: undefined,
        excluding: undefined,
      }),
    ).toBeUndefined();
  });

  it('returns nobody when the entity becomes shared with everyone', () => {
    expect(
      computeRecipientDifference({
        recipients: new Set(['owner']),
        excluding: undefined,
      }),
    ).toBeUndefined();
  });

  it('returns everyone but the new recipients when a shared entity becomes private', () => {
    expect(
      computeRecipientDifference({
        recipients: undefined,
        excluding: new Set(['owner']),
      }),
    ).toEqual({ excludedUserWorkspaceIds: ['owner'] });
  });

  it('returns everyone when a shared entity becomes private without an owner', () => {
    expect(
      computeRecipientDifference({
        recipients: undefined,
        excluding: new Set(),
      }),
    ).toEqual({ excludedUserWorkspaceIds: [] });
  });

  it('returns the previous recipients who are no longer recipients', () => {
    expect(
      computeRecipientDifference({
        recipients: new Set(['previous-owner', 'kept']),
        excluding: new Set(['kept', 'new-owner']),
      }),
    ).toEqual({ recipientUserWorkspaceIds: ['previous-owner'] });
  });

  it('returns nobody when every previous recipient keeps access', () => {
    expect(
      computeRecipientDifference({
        recipients: new Set(['owner']),
        excluding: new Set(['owner']),
      }),
    ).toBeUndefined();
  });
});
