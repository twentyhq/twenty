import { i18n } from '../../shared/i18n';

// Tools a proposal may run instead of its own; unknown alternatives are not offered
export const getAlternativeToolLabel = (toolName: string): string | null => {
  switch (toolName) {
    case 'draft_email':
      return i18n._('Save as draft');
    default:
      return null;
  }
};
