import { CRON_TRIGGER_MIN_SPREAD_MS } from 'twenty-shared/logic-function';

import { validateFlatTriggerCronSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-cron-settings.util';

describe('validateFlatTriggerCronSettings', () => {
  it('should accept a valid pattern with a spread', () => {
    expect(
      validateFlatTriggerCronSettings({
        universalSettings: {
          pattern: '0 9 * * 1',
          spreadMs: CRON_TRIGGER_MIN_SPREAD_MS,
        },
      }),
    ).toEqual([]);
  });

  it.each(['', 'every monday', '99 99 * * *'])(
    'should reject the pattern "%s"',
    (pattern) => {
      expect(
        validateFlatTriggerCronSettings({ universalSettings: { pattern } }),
      ).toHaveLength(1);
    },
  );

  it('should reject a spread below the minimum', () => {
    expect(
      validateFlatTriggerCronSettings({
        universalSettings: {
          pattern: '0 9 * * 1',
          spreadMs: CRON_TRIGGER_MIN_SPREAD_MS - 1,
        },
      }),
    ).toHaveLength(1);
  });
});
