import { type ColorScheme } from '@/ui/theme/types/ColorScheme';
import { type UiScale } from '@/ui/theme/types/UiScale';
import { toOpenRecordInPreference } from '@/workspace-member/utils/toOpenRecordInPreference';
import { isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type GetCurrentUserQuery } from '~/generated-metadata/graphql';

export const buildCurrentWorkspaceMember = (
  member: GetCurrentUserQuery['currentUser']['workspaceMember'],
) => {
  if (!isDefined(member)) {
    return null;
  }

  const recordFields: ObjectRecord | null = member.recordFields ?? null;
  const avatarUrl: unknown = recordFields?.avatarUrl;

  return {
    ...member,
    recordFields,
    avatarUrl: isString(avatarUrl) ? avatarUrl : null,
    colorScheme:
      (member.colorScheme as ColorScheme) ?? doNotTranslate('System'),
    uiScale: (member.uiScale as UiScale) ?? doNotTranslate('Default'),
    openRecordIn: toOpenRecordInPreference(member.openRecordIn),
    locale: (member.locale as keyof typeof APP_LOCALES) ?? SOURCE_LOCALE,
  };
};
