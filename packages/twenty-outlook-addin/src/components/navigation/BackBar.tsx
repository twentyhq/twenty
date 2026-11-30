import { IconButton } from 'twenty-ui/components/input';
import { IconChevronLeft } from 'twenty-ui/icon';

import { i18n } from '../../shared/i18n';

type BackBarProps = {
  onBack: () => void;
};

export const BackBar = ({ onBack }: BackBarProps) => (
  <div className="back-bar">
    <IconButton
      variant="ghost"
      size="sm"
      aria-label={i18n._('Back')}
      onClick={onBack}
    >
      <IconChevronLeft />
    </IconButton>
  </div>
);
