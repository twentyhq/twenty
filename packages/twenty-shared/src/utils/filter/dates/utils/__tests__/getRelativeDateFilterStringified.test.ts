import { FirstDayOfTheWeek } from '@/types/FirstDayOfTheWeek';
import { getRelativeDateFilterStringified } from '@/utils/filter/dates/utils/getRelativeDateFilterStringified';
import { relativeDateFilterStringifiedSchema } from '@/utils/filter/dates/utils/relativeDateFilterStringifiedSchema';

describe('getRelativeDateFilterStringified', () => {
  it.each([
    'PAST_30_DAY',
    'THIS_1_WEEK;;Europe/Paris;;',
    'NEXT_2_MONTH;;Asia/Kolkata;;SUNDAY;;',
  ])('writes back the relative date %s it was parsed from', (value) => {
    expect(
      getRelativeDateFilterStringified(
        relativeDateFilterStringifiedSchema.parse(value),
      ),
    ).toBe(value);
  });

  it('writes the current period with an amount of one', () => {
    expect(
      getRelativeDateFilterStringified({
        direction: 'THIS',
        unit: 'QUARTER',
        timezone: 'UTC',
        firstDayOfTheWeek: FirstDayOfTheWeek.MONDAY,
      }),
    ).toBe('THIS_1_QUARTER;;UTC;;MONDAY;;');
  });

  it('throws on a past or next period without an amount', () => {
    expect(() =>
      getRelativeDateFilterStringified({ direction: 'PAST', unit: 'DAY' }),
    ).toThrow();
  });
});
