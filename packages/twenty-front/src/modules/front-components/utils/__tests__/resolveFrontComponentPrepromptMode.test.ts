import { resolveFrontComponentPrepromptMode } from '@/front-components/utils/resolveFrontComponentPrepromptMode';

describe('resolveFrontComponentPrepromptMode', () => {
  it('downgrades SEND to PREFILL without a user activation', () => {
    expect(
      resolveFrontComponentPrepromptMode({
        requestedMode: 'SEND',
        isUserActive: false,
      }),
    ).toBe('PREFILL');
  });

  it('keeps SEND after a user activation', () => {
    expect(
      resolveFrontComponentPrepromptMode({
        requestedMode: 'SEND',
        isUserActive: true,
      }),
    ).toBe('SEND');
  });

  it('keeps PREFILL with or without a user activation', () => {
    expect(
      resolveFrontComponentPrepromptMode({
        requestedMode: 'PREFILL',
        isUserActive: true,
      }),
    ).toBe('PREFILL');
    expect(
      resolveFrontComponentPrepromptMode({
        requestedMode: 'PREFILL',
        isUserActive: false,
      }),
    ).toBe('PREFILL');
  });

  it('defaults to PREFILL when no mode is requested', () => {
    expect(
      resolveFrontComponentPrepromptMode({
        requestedMode: undefined,
        isUserActive: true,
      }),
    ).toBe('PREFILL');
  });
});
