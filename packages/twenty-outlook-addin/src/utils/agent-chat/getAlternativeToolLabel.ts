import { i18n } from '../../shared/i18n';

// Tools a proposal may run instead of its own, such as saving a draft rather than sending
export const getAlternativeToolLabel = (toolName: string): string | null => {
  switch (toolName) {
    case 'draft_email':
      return i18n._('Save as draft');
    case 'send_email':
      return i18n._('Send instead');
    default:
      return null;
  }
};
