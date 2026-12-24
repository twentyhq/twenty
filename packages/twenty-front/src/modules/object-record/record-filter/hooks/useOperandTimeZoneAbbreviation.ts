import { useTimeZoneAbbreviationForNowInUserTimeZone } from '@/object-record/record-filter/hooks/useTimeZoneAbbreviationForNowInUserTimeZone';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';

export const useOperandTimeZoneAbbreviation = () => {
  const { userTimeZoneAbbreviation } =
    useTimeZoneAbbreviationForNowInUserTimeZone();
  const { isSystemTimezone } = useUserTimezone();

  return isSystemTimezone ? null : userTimeZoneAbbreviation;
};
