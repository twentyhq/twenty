import { wasStateIssuedBeforeAccountChange } from 'src/engine/core-modules/application/connection-provider/utils/was-state-issued-before-account-change.util';

const ISSUED_AT_MILLISECONDS = 1_800_000_000_250;

describe('wasStateIssuedBeforeAccountChange', () => {
  it('is true when the connection was archived after the state was issued, even within the same second', () => {
    expect(
      wasStateIssuedBeforeAccountChange({
        stateIssuedAtMilliseconds: ISSUED_AT_MILLISECONDS,
        connectedAccount: {
          archivedAt: new Date(ISSUED_AT_MILLISECONDS + 100),
          authFailedAt: null,
        },
      }),
    ).toBe(true);
  });

  it('is true when the connection failed after the state was issued', () => {
    expect(
      wasStateIssuedBeforeAccountChange({
        stateIssuedAtMilliseconds: ISSUED_AT_MILLISECONDS,
        connectedAccount: {
          archivedAt: null,
          authFailedAt: new Date(ISSUED_AT_MILLISECONDS + 60_000),
        },
      }),
    ).toBe(true);
  });

  it('is false for a state issued after the change', () => {
    expect(
      wasStateIssuedBeforeAccountChange({
        stateIssuedAtMilliseconds: ISSUED_AT_MILLISECONDS,
        connectedAccount: {
          archivedAt: new Date(ISSUED_AT_MILLISECONDS - 60_000),
          authFailedAt: new Date(ISSUED_AT_MILLISECONDS - 1),
        },
      }),
    ).toBe(false);
  });

  it('is false for a healthy connection or a state without issuance time', () => {
    expect(
      wasStateIssuedBeforeAccountChange({
        stateIssuedAtMilliseconds: ISSUED_AT_MILLISECONDS,
        connectedAccount: { archivedAt: null, authFailedAt: null },
      }),
    ).toBe(false);
    expect(
      wasStateIssuedBeforeAccountChange({
        stateIssuedAtMilliseconds: undefined,
        connectedAccount: {
          archivedAt: new Date(ISSUED_AT_MILLISECONDS + 60_000),
          authFailedAt: null,
        },
      }),
    ).toBe(false);
  });
});
