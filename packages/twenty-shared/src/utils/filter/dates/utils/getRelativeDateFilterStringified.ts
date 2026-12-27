import { doNotTranslate } from '@/i18n/do-not-translate';
import { type RelativeDateFilter } from '@/utils/filter/dates/utils/relativeDateFilterSchema';
import { isDefined } from '@/utils/validation/isDefined';
import { isNonEmptyString } from '@sniptt/guards';

export const getRelativeDateFilterStringified = ({
  direction,
  amount,
  unit,
  timezone,
  firstDayOfTheWeek,
}: RelativeDateFilter) => {
  if (direction !== 'THIS' && (!isDefined(amount) || amount <= 0)) {
    throw new Error(
      doNotTranslate(
        'Amount must be defined and greater than 0 for relative date filters',
      ),
    );
  }

  const relativeDateFilterStringified = `${direction}_${direction === 'THIS' ? 1 : amount}_${unit}`;

  if (!isNonEmptyString(timezone)) {
    return relativeDateFilterStringified;
  }

  return isNonEmptyString(firstDayOfTheWeek)
    ? `${relativeDateFilterStringified};;${timezone};;${firstDayOfTheWeek};;`
    : `${relativeDateFilterStringified};;${timezone};;`;
};
