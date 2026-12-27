import { Injectable, Logger } from '@nestjs/common';

import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { CreateCalendarEventToolInputZodSchema } from 'src/engine/core-modules/tool/tools/calendar-tool/calendar-tool.schema';
import { type CreateCalendarEventToolInput } from 'src/engine/core-modules/tool/tools/calendar-tool/types/create-calendar-event-tool-input.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { CalendarEventCreationException } from 'src/modules/calendar/calendar-event-creation-manager/exceptions/calendar-event-creation.exception';
import { type CalendarEventComposerResult } from 'src/modules/calendar/calendar-event-creation-manager/types/calendar-event-composer-result.type';
import { CalendarEventComposerService } from 'src/modules/calendar/calendar-event-creation-manager/services/calendar-event-composer.service';
import { CreateCalendarEventService } from 'src/modules/calendar/calendar-event-creation-manager/services/create-calendar-event.service';

@Injectable()
export class CreateCalendarEventTool implements Tool {
  private readonly logger = new Logger(CreateCalendarEventTool.name);

  description =
    'Create a calendar event on a connected Google or Microsoft account. Requires CREATE_CALENDAR_EVENT_TOOL permission. Set sendInvitations to true to attach attendees and email them an invitation; when false the event is created with no attendees and nobody is notified.';
  inputSchema = CreateCalendarEventToolInputZodSchema;
  isOpenWorld = true;

  constructor(
    private readonly calendarEventComposerService: CalendarEventComposerService,
    private readonly createCalendarEventService: CreateCalendarEventService,
    private readonly i18nService: I18nService,
  ) {}

  async execute(
    parameters: CreateCalendarEventToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    try {
      const result =
        await this.calendarEventComposerService.composeCalendarEvent({
          parameters,
          workspaceId: context.workspaceId,
          userWorkspaceId: context.userWorkspaceId,
        });

      return await this.createComposedCalendarEvent({
        result,
        workspaceId: context.workspaceId,
      });
    } catch (error) {
      return this.buildFailureOutput(error);
    }
  }

  async executeWorkflowStep(
    parameters: CreateCalendarEventToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    try {
      const result =
        await this.calendarEventComposerService.composeCalendarEventForWorkflowStep(
          { parameters, workspaceId: context.workspaceId },
        );

      return await this.createComposedCalendarEvent({
        result,
        workspaceId: context.workspaceId,
      });
    } catch (error) {
      return this.buildFailureOutput(error);
    }
  }

  private async createComposedCalendarEvent({
    result,
    workspaceId,
  }: {
    result: CalendarEventComposerResult;
    workspaceId: string;
  }): Promise<ToolOutput> {
    if (!result.success) {
      return {
        success: false,
        message: 'Failed to create calendar event',
        error: this.i18nService.getI18nInstance(SOURCE_LOCALE)._(result.error),
      };
    }

    const { data } = result;

    const createdEvent =
      await this.createCalendarEventService.createComposedCalendarEvent(data);

    await this.createCalendarEventService.persistCalendarEvent(
      createdEvent,
      data,
      workspaceId,
    );

    this.logger.log(
      `Calendar event "${createdEvent.title}" created on connected account ${data.connectedAccount.id}`,
    );

    return {
      success: true,
      message: `Calendar event "${createdEvent.title}" created`,
      result: {
        iCalUid: createdEvent.iCalUid,
        externalEventId: createdEvent.id,
        title: createdEvent.title,
        startsAt: createdEvent.startsAt,
        endsAt: createdEvent.endsAt,
        conferenceLink: createdEvent.conferenceLinkUrl || undefined,
        attendeeCount: createdEvent.participants.filter(
          (participant) => !participant.isOrganizer,
        ).length,
        connectedAccountId: data.connectedAccount.id,
      },
    };
  }

  private buildFailureOutput(error: unknown): ToolOutput {
    if (error instanceof CalendarEventCreationException) {
      return {
        success: false,
        message: 'Failed to create calendar event',
        error: error.message,
      };
    }

    this.logger.error(`Failed to create calendar event: ${error}`);

    return {
      success: false,
      message: 'Failed to create calendar event',
      error:
        error instanceof Error
          ? error.message
          : 'Failed to create calendar event',
    };
  }
}
