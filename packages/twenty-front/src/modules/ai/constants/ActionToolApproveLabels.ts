import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

export const ACTION_TOOL_APPROVE_LABELS: Partial<
  Record<string, MessageDescriptor>
> = {
  http_request: msg`Send request`,
  send_email: msg`Send email`,
  draft_email: msg`Save as draft`,
  create_calendar_event: msg`Create event`,
  share_record: msg`Share record`,
  save_campaign: msg`Save campaign`,
  code_interpreter: msg`Run code`,
};
