import { isTriggerOfType } from 'src/engine/core-modules/trigger/utils/is-trigger-of-type.util';

describe('isTriggerOfType', () => {
  it('should say whether a trigger is of the type', () => {
    const trigger = { type: 'CRON' as const };

    expect(isTriggerOfType(trigger, 'CRON')).toBe(true);
    expect(isTriggerOfType(trigger, 'DATABASE_EVENT')).toBe(false);
  });
});
