import { i18n } from '../../shared/i18n';

type OtherAppRequestNoticeProps = {
  url: string;
};

export const OtherAppRequestNotice = ({ url }: OtherAppRequestNoticeProps) => (
  <p className="other-app-request muted">
    {i18n._(
      'Another app made this request, so it can only be answered from that app.',
    )}{' '}
    <a href={url} target="_blank" rel="noreferrer">
      {i18n._('Open in Twenty')}
    </a>
  </p>
);
