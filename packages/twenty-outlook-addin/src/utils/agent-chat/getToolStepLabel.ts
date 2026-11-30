import { isDefined } from 'twenty-shared/utils';
import { i18n } from '../../shared/i18n';
import { formatToolName } from '../formatToolName';
import { getRecordToolLabel } from './getRecordToolLabel';
import { unwrapToolCall } from './unwrapToolCall';

export const getToolStepLabel = ({
  toolName: calledToolName,
  input: calledInput,
  isFinished,
}: {
  toolName: string;
  input: unknown;
  isFinished: boolean;
}): string => {
  const { toolName, input } = unwrapToolCall({
    toolName: calledToolName,
    input: calledInput,
  });

  const recordToolLabel = getRecordToolLabel({ toolName, input, isFinished });

  if (isDefined(recordToolLabel)) {
    return recordToolLabel;
  }

  switch (toolName) {
    case 'learn_tools':
      return isFinished ? i18n._('Learned tools') : i18n._('Learning tools');
    case 'load_skills':
      return isFinished ? i18n._('Loaded skills') : i18n._('Loading skills');
    case 'web_search':
      return isFinished
        ? i18n._('Searched the web')
        : i18n._('Searching the web');
    case 'send_email':
      return isFinished ? i18n._('Sent an email') : i18n._('Sending an email');
    case 'draft_email':
      return isFinished
        ? i18n._('Drafted an email')
        : i18n._('Drafting an email');
    default: {
      const label = formatToolName(toolName).toLowerCase();

      return isFinished
        ? i18n._('Ran {label}', { label })
        : i18n._('Running {label}', { label });
    }
  }
};
