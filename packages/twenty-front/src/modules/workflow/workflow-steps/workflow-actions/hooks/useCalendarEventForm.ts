import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type CalendarEventFormData } from '@/workflow/types/CalendarEventFormData';
import { type WorkflowCreateCalendarEventAction } from '@/workflow/types/Workflow';
import { useState } from 'react';
import { type JsonValue } from 'type-fest';

export const useCalendarEventForm = ({
  action,
  actionOptions,
}: WorkflowActionEditorProps<WorkflowCreateCalendarEventAction>) => {
  const [formData, setFormData] = useState<CalendarEventFormData>(() => {
    const input = action.settings.input;

    return {
      connectedAccountId: input.connectedAccountId,
      title: input.title,
      description: input.description ?? '',
      location: input.location ?? '',
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      isFullDay: input.isFullDay,
      timeZone: input.timeZone ?? '',
      attendees: input.attendees ?? '',
      sendInvitations: input.sendInvitations,
      addConferencing: input.addConferencing,
    };
  });

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
  });

  const handleFieldChange = (
    fieldName: keyof CalendarEventFormData,
    updatedValue: JsonValue,
  ) => {
    const newFormData: CalendarEventFormData = {
      ...formData,
      [fieldName]: updatedValue,
    };

    setFormData(newFormData);
    saveSettings({ input: newFormData });
  };

  return {
    formData,
    handleFieldChange,
  };
};
