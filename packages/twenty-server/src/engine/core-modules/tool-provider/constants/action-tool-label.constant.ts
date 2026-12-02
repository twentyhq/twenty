import { msg } from '@lingui/core/macro';

import { type ActionToolLabel } from 'src/engine/core-modules/tool-provider/types/action-tool-label.type';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

export const ACTION_TOOL_IDS = [
  'http_request',
  'send_email',
  'draft_email',
  'find_connected_accounts',
  'create_calendar_event',
  'search_help_center',
  'code_interpreter',
  'save_campaign',
  'create_file_upload',
  'complete_file_upload',
  'share_record',
  'read_file',
] as const;

export type ActionToolId = (typeof ACTION_TOOL_IDS)[number];

export const ACTION_TOOL_LABELS: Record<ActionToolId, ActionToolLabel> = {
  http_request: {
    label: i18nLabel(msg`HTTP Request`),
    icon: 'IconWorld',
  },
  send_email: {
    label: i18nLabel(msg`Send Email`),
    icon: 'IconMail',
  },
  draft_email: {
    label: i18nLabel(msg`Draft Email`),
    icon: 'IconMail',
  },
  find_connected_accounts: {
    label: i18nLabel(msg`Find Connected Accounts`),
    icon: 'IconAt',
  },
  create_calendar_event: {
    label: i18nLabel(msg`Create Calendar Event`),
    icon: 'IconCalendarEvent',
  },
  search_help_center: {
    label: i18nLabel(msg`Search Help Center`),
  },
  code_interpreter: {
    label: i18nLabel(msg`Code Interpreter`),
  },
  read_file: {
    label: i18nLabel(msg`Read File`),
  },
  save_campaign: {
    label: i18nLabel(msg`Save Campaign`),
  },
  create_file_upload: {
    label: i18nLabel(msg`Create File Upload`),
  },
  complete_file_upload: {
    label: i18nLabel(msg`Complete File Upload`),
  },
  share_record: {
    label: i18nLabel(msg`Share Record`),
  },
};
