import { type BuiltInAccountApp } from '@/settings/app-preferences/types/BuiltInAccountApp';

const EMAIL_OBJECT_NAMES = ['message', 'messageThread', 'messageParticipant'];

const CALENDAR_OBJECT_NAMES = ['calendarEvent', 'calendarEventParticipant'];

export const getBuiltInAccountAppObjectNames = ({
  hasEmails,
  hasCalendar,
}: Pick<BuiltInAccountApp, 'hasEmails' | 'hasCalendar'>): string[] => [
  ...(hasEmails ? EMAIL_OBJECT_NAMES : []),
  ...(hasCalendar ? CALENDAR_OBJECT_NAMES : []),
];
