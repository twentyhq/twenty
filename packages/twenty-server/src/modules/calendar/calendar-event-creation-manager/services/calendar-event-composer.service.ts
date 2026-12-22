import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { MAX_EMAIL_RECIPIENTS } from 'twenty-shared/constants';
import { isDefined, isNonEmptyArray, isValidUuid } from 'twenty-shared/utils';
import { type Repository } from 'typeorm';
import { z } from 'zod';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getCallerUserWorkspaceId } from 'src/engine/metadata-modules/connected-account/utils/get-caller-user-workspace-id.util';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import { selectConnectedAccountIdForCaller } from 'src/engine/metadata-modules/connected-account/utils/select-connected-account-id-for-caller.util';
import { getMissingCreateEventScopes } from 'src/modules/calendar/calendar-event-creation-manager/utils/get-missing-create-event-scopes.util';
import { isCalendarCreationSupportedProvider } from 'src/modules/calendar/calendar-event-creation-manager/utils/is-calendar-creation-supported-provider.util';
import { isValidTimeZone } from 'src/modules/calendar/calendar-event-creation-manager/utils/is-valid-time-zone.util';
import { normalizeCalendarEventRecurrence } from 'src/modules/calendar/calendar-event-creation-manager/utils/normalize-calendar-event-recurrence.util';
import { resolveCalendarEventTimeZone } from 'src/modules/calendar/calendar-event-creation-manager/utils/resolve-calendar-event-time-zone.util';
import { type CalendarEventComposerResult } from 'src/modules/calendar/calendar-event-creation-manager/types/calendar-event-composer-result.type';
import { type CalendarEventToCreate } from 'src/modules/calendar/calendar-event-creation-manager/types/calendar-event-to-create.type';
import { type ComposeCalendarEventParams } from 'src/modules/calendar/calendar-event-creation-manager/types/compose-calendar-event-params.type';

// Timed events need an absolute instant, so the date-time must carry an explicit
// UTC offset (Z or ±hh:mm); without one the instant is ambiguous and providers
// would schedule it at the wrong time. All-day boundaries are calendar dates.
const offsetDateTimeSchema = z.string().datetime({ offset: true });
const dateSchema = z.string().date();

type ResolvedCalendarAccount =
  | {
      connectedAccount: ConnectedAccountEntity;
      calendarChannel: CalendarChannelEntity;
    }
  | { error: MessageDescriptor };

@Injectable()
export class CalendarEventComposerService {
  private readonly emailSchema = z.string().trim().pipe(z.email());

  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
  ) {}

  async composeCalendarEvent({
    parameters,
    workspaceId,
    authContext,
  }: {
    parameters: ComposeCalendarEventParams;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<CalendarEventComposerResult> {
    const normalizedInput = this.normalizeAndValidateInput(parameters);

    if ('error' in normalizedInput) {
      return { success: false, error: normalizedInput.error };
    }

    const resolution = await this.resolveCalendarAccount({
      connectedAccountId: parameters.connectedAccountId,
      workspaceId,
      callerUserWorkspaceId: getCallerUserWorkspaceId(authContext),
    });

    if ('error' in resolution) {
      return { success: false, error: resolution.error };
    }

    const { connectedAccount, calendarChannel } = resolution;

    const missingScopes = getMissingCreateEventScopes(connectedAccount);

    if (missingScopes.length > 0) {
      const missingScopeList = missingScopes.join(', ');

      return {
        success: false,
        error: msg`The connected ${connectedAccount.provider} account is missing calendar permissions (${missingScopeList}). Please reconnect the account to grant calendar access.`,
      };
    }

    return {
      success: true,
      data: { input: normalizedInput, connectedAccount, calendarChannel },
    };
  }

  private normalizeAndValidateInput(
    params: ComposeCalendarEventParams,
  ): CalendarEventToCreate | { error: MessageDescriptor } {
    const title = params.title?.trim();

    if (!isNonEmptyString(title)) {
      return { error: msg`A title is required to create a calendar event` };
    }

    const isFullDay = params.isFullDay ?? false;

    const datesError = this.validateDates(
      params.startsAt,
      params.endsAt,
      isFullDay,
    );

    if (isDefined(datesError)) {
      return { error: datesError };
    }

    const timeZone = resolveCalendarEventTimeZone(params.timeZone);

    if (!isValidTimeZone(timeZone)) {
      return {
        error: msg`timeZone "${timeZone}" is not a valid IANA time zone`,
      };
    }

    const recurrence = isDefined(params.recurrence)
      ? normalizeCalendarEventRecurrence({
          recurrence: params.recurrence,
          startsAt: params.startsAt,
          isFullDay,
          timeZone,
        })
      : undefined;

    if (isDefined(recurrence) && 'error' in recurrence) {
      return { error: recurrence.error };
    }

    const sendInvitations = params.sendInvitations ?? false;
    // Attendees are only ever attached when the caller explicitly opts in to
    // notifying them, so creating an event never silently emails external people.
    const attendeeEmails = sendInvitations
      ? this.parseAttendeeEmails(params.attendees)
      : [];

    if (attendeeEmails.length > MAX_EMAIL_RECIPIENTS) {
      const attendeeCount = attendeeEmails.length;

      return {
        error: msg`Too many attendees: ${attendeeCount}. Maximum allowed is ${MAX_EMAIL_RECIPIENTS}.`,
      };
    }

    const invalidAttendees = attendeeEmails.filter(
      (email) => !this.emailSchema.safeParse(email).success,
    );

    if (invalidAttendees.length > 0) {
      const invalidAttendeeList = invalidAttendees.join(', ');

      return {
        error: msg`Invalid attendee email addresses: ${invalidAttendeeList}`,
      };
    }

    return {
      title,
      description: params.description,
      location: params.location,
      startsAt: params.startsAt,
      endsAt: params.endsAt,
      isFullDay,
      timeZone,
      attendees: attendeeEmails.map((email) => ({ email })),
      sendInvitations,
      addConferencing: params.addConferencing ?? false,
      recurrence,
    };
  }

  // All-day boundaries collapse to a date, so they must be validated at day
  // granularity; timed boundaries are absolute instants and must carry an offset.
  private validateDates(
    startsAt: string,
    endsAt: string,
    isFullDay: boolean,
  ): MessageDescriptor | undefined {
    if (isFullDay) {
      const startDate = startsAt.slice(0, 10);
      const endDate = endsAt.slice(0, 10);

      if (
        !dateSchema.safeParse(startDate).success ||
        !dateSchema.safeParse(endDate).success
      ) {
        return msg`startsAt and endsAt must be valid ISO 8601 dates`;
      }

      if (endDate <= startDate) {
        return msg`endsAt must be a later day than startsAt for all-day events`;
      }

      return undefined;
    }

    if (
      !offsetDateTimeSchema.safeParse(startsAt).success ||
      !offsetDateTimeSchema.safeParse(endsAt).success
    ) {
      return msg`startsAt and endsAt must be ISO 8601 date-times with an offset (e.g. 2026-07-01T15:00:00Z)`;
    }

    if (Date.parse(endsAt) <= Date.parse(startsAt)) {
      return msg`endsAt must be after startsAt`;
    }

    return undefined;
  }

  private parseAttendeeEmails(attendees: string | undefined): string[] {
    return (attendees ?? '')
      .split(',')
      .map((email) => email.trim())
      .filter((email) => email.length > 0);
  }

  private async resolveCalendarAccount({
    connectedAccountId,
    workspaceId,
    callerUserWorkspaceId,
  }: {
    connectedAccountId: string | undefined;
    workspaceId: string;
    callerUserWorkspaceId: string | undefined;
  }): Promise<ResolvedCalendarAccount> {
    // A blank id (the workflow node's default) falls back to the default account.
    if (isNonEmptyString(connectedAccountId)) {
      if (!isValidUuid(connectedAccountId)) {
        return {
          error: msg`The provided connectedAccountId is not a valid UUID`,
        };
      }

      const connectedAccount = await this.connectedAccountRepository.findOne({
        where: { id: connectedAccountId, workspaceId },
      });

      if (
        !isDefined(connectedAccount) ||
        (isDefined(callerUserWorkspaceId) &&
          !isConnectedAccountUsableByCaller({
            connectedAccount,
            userWorkspaceId: callerUserWorkspaceId,
          }))
      ) {
        return {
          error: msg`No connected account found for id "${connectedAccountId}"`,
        };
      }

      if (!isCalendarCreationSupportedProvider(connectedAccount.provider)) {
        return {
          error: msg`Calendar event creation is only supported for Google, Microsoft and CalDAV accounts (got ${connectedAccount.provider})`,
        };
      }

      const calendarChannel = await this.findSyncEnabledCalendarChannel(
        connectedAccount.id,
        workspaceId,
      );

      if (!isDefined(calendarChannel)) {
        return {
          error: msg`Connected account "${connectedAccountId}" has no calendar channel with sync enabled. Enable calendar sync for this account first.`,
        };
      }

      return { connectedAccount, calendarChannel };
    }

    return this.resolveDefaultCalendarAccount({
      workspaceId,
      callerUserWorkspaceId,
    });
  }

  // Only sync-enabled channels are eligible: a created event is reconciled by the
  // provider sync, which skips channels whose sync is disabled.
  private async resolveDefaultCalendarAccount({
    workspaceId,
    callerUserWorkspaceId,
  }: {
    workspaceId: string;
    callerUserWorkspaceId: string | undefined;
  }): Promise<ResolvedCalendarAccount> {
    const calendarChannels = await this.calendarChannelRepository.find({
      where: { workspaceId, isSyncEnabled: true },
      relations: { connectedAccount: true },
      order: { createdAt: 'ASC' },
    });

    const eligibleCalendarChannels = calendarChannels.filter(
      (channel) =>
        isDefined(channel.connectedAccount) &&
        !isDefined(channel.connectedAccount.archivedAt) &&
        isCalendarCreationSupportedProvider(channel.connectedAccount.provider),
    );

    if (!isNonEmptyArray(eligibleCalendarChannels)) {
      return {
        error: msg`No Google, Microsoft or CalDAV account with calendar sync is connected in this workspace`,
      };
    }

    if (!isDefined(callerUserWorkspaceId)) {
      const [calendarChannel] = eligibleCalendarChannels;

      return {
        connectedAccount: calendarChannel.connectedAccount,
        calendarChannel,
      };
    }

    const usableConnectedAccountId = selectConnectedAccountIdForCaller({
      connectedAccounts: eligibleCalendarChannels.map(
        ({ connectedAccount }) => connectedAccount,
      ),
      userWorkspaceId: callerUserWorkspaceId,
    });
    const usableCalendarChannel = eligibleCalendarChannels.find(
      ({ connectedAccountId }) =>
        connectedAccountId === usableConnectedAccountId,
    );

    if (!isDefined(usableCalendarChannel)) {
      return {
        error: msg`No Google, Microsoft or CalDAV account with calendar sync is available to this user`,
      };
    }

    return {
      connectedAccount: usableCalendarChannel.connectedAccount,
      calendarChannel: usableCalendarChannel,
    };
  }

  private async findSyncEnabledCalendarChannel(
    connectedAccountId: string,
    workspaceId: string,
  ): Promise<CalendarChannelEntity | null> {
    return this.calendarChannelRepository.findOne({
      where: { connectedAccountId, workspaceId, isSyncEnabled: true },
      order: { createdAt: 'ASC' },
    });
  }
}
