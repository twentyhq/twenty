import {
  type ApplicationCategory,
  TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/application';

// Drop an entry once its app is published with `categories` instead of `category`
export const FIRST_PARTY_APPLICATION_CATEGORIES = new Map<
  string,
  ApplicationCategory[]
>([
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.SLACK, ['Talk to Twenty']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.GOOGLE_CHAT, ['Talk to Twenty']],
  [
    TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.TELEGRAM,
    ['Messaging channels', 'Talk to Twenty'],
  ],
  [
    TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.TEAMS,
    ['Calls & meetings', 'Talk to Twenty'],
  ],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.CALL_RECORDER, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.FATHOM, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.FIREFLIES, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.GRANOLA, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.MEET, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.AIRCALL, ['Calls & meetings']],
  [TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS.ALLO, ['Calls & meetings']],
]);
