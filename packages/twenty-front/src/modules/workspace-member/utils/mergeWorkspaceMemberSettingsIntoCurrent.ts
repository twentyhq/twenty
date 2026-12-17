import { isNull, isNumber, isString } from '@sniptt/guards';

import { type CurrentWorkspaceMember } from '@/auth/states/currentWorkspaceMemberState';
import { isOpenRecordIn } from '@/workspace-member/utils/toOpenRecordInPreference';
import { UI_SCALE_VALUES } from 'twenty-shared/constants';
import { type OpenRecordIn } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import {
  WorkspaceMemberDateFormatEnum,
  WorkspaceMemberNumberFormatEnum,
  WorkspaceMemberTimeFormatEnum,
} from '~/generated-metadata/graphql';
import { type ColorScheme } from '@/ui/theme/types/ColorScheme';

export type WorkspaceMemberNameUpdate = {
  firstName: string;
  lastName: string;
};

export type WorkspaceMemberSettingsUpdateInput = {
  name?: WorkspaceMemberNameUpdate;
  jobTitle?: string | null;
  colorScheme?: string;
  uiScale?: string;
  openRecordIn?: OpenRecordIn;
  avatarUrl?: string | null;
  locale?: string;
  calendarStartDay?: number;
  timeZone?: string;
  dateFormat?: string;
  timeFormat?: string;
  numberFormat?: string;
  position?: number;
};

const isColorScheme = (value: unknown): value is ColorScheme =>
  value === 'Dark' || value === 'Light' || value === 'System';

const WORKSPACE_MEMBER_DATE_FORMAT_VALUES: ReadonlySet<string> = new Set(
  Object.values(WorkspaceMemberDateFormatEnum),
);

const isWorkspaceMemberDateFormat = (
  value: unknown,
): value is NonNullable<CurrentWorkspaceMember['dateFormat']> =>
  isString(value) && WORKSPACE_MEMBER_DATE_FORMAT_VALUES.has(value);

const WORKSPACE_MEMBER_TIME_FORMAT_VALUES: ReadonlySet<string> = new Set(
  Object.values(WorkspaceMemberTimeFormatEnum),
);

const isWorkspaceMemberTimeFormat = (
  value: unknown,
): value is NonNullable<CurrentWorkspaceMember['timeFormat']> =>
  isString(value) && WORKSPACE_MEMBER_TIME_FORMAT_VALUES.has(value);

const WORKSPACE_MEMBER_NUMBER_FORMAT_VALUES: ReadonlySet<string> = new Set(
  Object.values(WorkspaceMemberNumberFormatEnum),
);

const isWorkspaceMemberNumberFormat = (
  value: unknown,
): value is NonNullable<CurrentWorkspaceMember['numberFormat']> =>
  isString(value) && WORKSPACE_MEMBER_NUMBER_FORMAT_VALUES.has(value);

const mergeReadableFields = <TRecord extends Record<string, unknown>>(
  fields: TRecord,
  changes: Record<string, unknown>,
) => ({
  ...fields,
  ...Object.fromEntries(
    Object.entries(changes).filter(
      ([key]) => Object.hasOwn(fields, key) && isDefined(fields[key]),
    ),
  ),
});

export const mergeWorkspaceMemberSettingsIntoCurrent = (
  previous: CurrentWorkspaceMember,
  update: WorkspaceMemberSettingsUpdateInput | Record<string, unknown>,
): CurrentWorkspaceMember => {
  if (!isPlainObject(update)) {
    return { ...previous };
  }

  const changes: Partial<CurrentWorkspaceMember> = {};
  const nameChanges: Partial<WorkspaceMemberNameUpdate> = {};

  if (isPlainObject(update.name)) {
    if (isString(update.name.firstName)) {
      nameChanges.firstName = update.name.firstName;
    }
    if (isString(update.name.lastName)) {
      nameChanges.lastName = update.name.lastName;
    }
  }

  if (isString(update.jobTitle) || isNull(update.jobTitle)) {
    changes.jobTitle = update.jobTitle;
  }

  if (isString(update.locale) || isNull(update.locale)) {
    changes.locale = update.locale;
  }

  if (isColorScheme(update.colorScheme)) {
    changes.colorScheme = update.colorScheme;
  }

  const uiScale = UI_SCALE_VALUES.find((scale) => scale === update.uiScale);
  if (isDefined(uiScale)) {
    changes.uiScale = uiScale;
  }

  if (isOpenRecordIn(update.openRecordIn)) {
    changes.openRecordIn = update.openRecordIn;
  }

  if (isString(update.avatarUrl) || isNull(update.avatarUrl)) {
    changes.avatarUrl = update.avatarUrl || null;
  }

  if (isString(update.timeZone) || isNull(update.timeZone)) {
    changes.timeZone = update.timeZone;
  }

  if (
    isNull(update.dateFormat) ||
    isWorkspaceMemberDateFormat(update.dateFormat)
  ) {
    changes.dateFormat = update.dateFormat;
  }

  if (
    isNull(update.timeFormat) ||
    isWorkspaceMemberTimeFormat(update.timeFormat)
  ) {
    changes.timeFormat = update.timeFormat;
  }

  if (
    isNull(update.numberFormat) ||
    isWorkspaceMemberNumberFormat(update.numberFormat)
  ) {
    changes.numberFormat = update.numberFormat;
  }

  if (
    isNull(update.calendarStartDay) ||
    (isNumber(update.calendarStartDay) &&
      Number.isFinite(update.calendarStartDay))
  ) {
    changes.calendarStartDay = update.calendarStartDay;
  }

  const next = {
    ...previous,
    ...changes,
    name: { ...previous.name, ...nameChanges },
  };
  const fields = previous.recordFields;

  if (isDefined(fields) && fields.id === previous.id) {
    next.recordFields = mergeReadableFields(fields, changes);
    if (isPlainObject(fields.name)) {
      next.recordFields.name = mergeReadableFields(fields.name, nameChanges);
    }
  }

  return next;
};
