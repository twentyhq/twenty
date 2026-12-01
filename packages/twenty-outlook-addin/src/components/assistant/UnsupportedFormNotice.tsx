import { IconForms } from 'twenty-ui/icon';

import { i18n } from '../../shared/i18n';

type UnsupportedFormNoticeProps = {
  frontendUrl: string;
};

export const UnsupportedFormNotice = ({
  frontendUrl,
}: UnsupportedFormNoticeProps) => (
  <div className="approval-outcome" role="note">
    <div className="approval-outcome-line">
      <IconForms size={14} />
      <span>{i18n._('The assistant is waiting for a form.')}</span>
    </div>
    <p className="approval-outcome-error">
      {i18n._('Forms cannot be filled in from Outlook.')}{' '}
      <a href={frontendUrl} target="_blank" rel="noreferrer">
        {i18n._('Continue in Twenty')}
      </a>
    </p>
  </div>
);
