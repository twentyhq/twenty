import { selectUnsubscribeHostnamesToRepair } from 'src/engine/core-modules/emailing-domain/utils/select-unsubscribe-hostnames-to-repair.util';

describe('selectUnsubscribeHostnamesToRepair', () => {
  it('should reach every hostname within the minimum number of sweeps when more need repair than one sweep allows', () => {
    const items = Array.from({ length: 27 }, (_, index) => ({
      id: `id-${String(index).padStart(2, '0')}`,
    }));

    const repairedIds = new Set<string>();

    for (let sweepHour = 1000; sweepHour < 1003; sweepHour++) {
      for (const item of selectUnsubscribeHostnamesToRepair({
        items,
        sweepHour,
        maxRepairs: 10,
      })) {
        repairedIds.add(item.id);
      }
    }

    expect(repairedIds.size).toBe(27);
  });

  it('should repair everything in one sweep when under the cap', () => {
    expect(
      selectUnsubscribeHostnamesToRepair({
        items: [{ id: 'b' }, { id: 'a' }],
        sweepHour: 7,
        maxRepairs: 10,
      }),
    ).toEqual([{ id: 'a' }, { id: 'b' }]);
  });
});
