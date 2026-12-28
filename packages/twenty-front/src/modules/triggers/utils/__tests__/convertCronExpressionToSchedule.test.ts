import { convertCronExpressionToSchedule } from '@/triggers/utils/convertCronExpressionToSchedule';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';

describe('convertCronExpressionToSchedule', () => {
  it.each([
    ['30 9 */2 * *', 'DAYS'],
    ['15 */3 * * *', 'HOURS'],
    ['*/10 * * * *', 'MINUTES'],
    ['0 9 * * 1', 'CUSTOM'],
  ])(
    'opens %s in the %s schedule mode and keeps the same pattern',
    (pattern, type) => {
      const triggerSchedule = convertCronExpressionToSchedule(pattern);

      expect(triggerSchedule.type).toBe(type);
      expect(convertScheduleToCronExpression(triggerSchedule)).toBe(pattern);
    },
  );
});
