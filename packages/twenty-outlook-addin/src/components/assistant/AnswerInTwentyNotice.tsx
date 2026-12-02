import { i18n } from '../../shared/i18n';

type AnswerInTwentyNoticeProps = {
  url: string;
};

export const AnswerInTwentyNotice = ({ url }: AnswerInTwentyNoticeProps) => (
  <p className="answer-in-twenty muted">
    {i18n._(
      'This request was made in Twenty, so it can only be answered there.',
    )}{' '}
    <a href={url} target="_blank" rel="noreferrer">
      {i18n._('Answer in Twenty')}
    </a>
  </p>
);
