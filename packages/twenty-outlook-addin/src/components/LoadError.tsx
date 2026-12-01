import { IconRefresh } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { i18n } from '../shared/i18n';

type LoadErrorProps = {
  errorMessage: string;
  onRetry: () => void;
};

export const LoadError = ({ errorMessage, onRetry }: LoadErrorProps) => (
  <div className="record-page-status load-error" role="alert">
    <p className="error-message">{errorMessage}</p>
    <Button
      variant="outline"
      size="sm"
      startIcon={<IconRefresh />}
      onClick={onRetry}
    >
      {i18n._('Try again')}
    </Button>
  </div>
);
