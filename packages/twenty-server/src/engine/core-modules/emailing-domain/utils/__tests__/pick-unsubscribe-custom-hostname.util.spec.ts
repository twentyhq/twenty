import { pickUnsubscribeCustomHostname } from 'src/engine/core-modules/emailing-domain/utils/pick-unsubscribe-custom-hostname.util';

describe('pickUnsubscribeCustomHostname', () => {
  it('should pick the live hostname when a deleted one is listed first', () => {
    expect(
      pickUnsubscribeCustomHostname([
        { id: 'deleted', status: 'deleted' as const },
        { id: 'live', status: 'active' as const },
      ]),
    ).toEqual({ id: 'live', status: 'active' });
  });

  it('should pick the deleted hostname when nothing else is listed', () => {
    expect(
      pickUnsubscribeCustomHostname([
        { id: 'deleted', status: 'deleted' as const },
      ]),
    ).toEqual({ id: 'deleted', status: 'deleted' });
  });

  it('should pick nothing from an empty list', () => {
    expect(pickUnsubscribeCustomHostname([])).toBeUndefined();
  });
});
