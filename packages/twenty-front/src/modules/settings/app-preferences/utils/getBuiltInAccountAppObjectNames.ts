import { StandardObjectNameSingular } from 'twenty-shared/types';

import { type BuiltInAccountApp } from '@/settings/app-preferences/types/BuiltInAccountApp';

const EMAIL_OBJECT_NAMES = [
  StandardObjectNameSingular.Message,
  StandardObjectNameSingular.MessageThread,
  StandardObjectNameSingular.MessageParticipant,
];

const CALENDAR_OBJECT_NAMES = [
  StandardObjectNameSingular.CalendarEvent,
  StandardObjectNameSingular.CalendarEventParticipant,
];

export const getBuiltInAccountAppObjectNames = ({
  hasEmails,
  hasCalendar,
}: Pick<
  BuiltInAccountApp,
  'hasEmails' | 'hasCalendar'
>): StandardObjectNameSingular[] => [
  ...(hasEmails ? EMAIL_OBJECT_NAMES : []),
  ...(hasCalendar ? CALENDAR_OBJECT_NAMES : []),
];
