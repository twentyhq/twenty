import { isDefined } from 'twenty-shared/utils';

type InboxThreadTextProps = {
  title: string;
  preview: string | null;
  lastActivity: string | null;
};

export const InboxThreadText = ({
  title,
  preview,
  lastActivity,
}: InboxThreadTextProps) => (
  <span className="record-row-text">
    <span className="inbox-thread-heading">
      <span className="record-row-label">{title}</span>
      {isDefined(lastActivity) && (
        <span className="record-row-type muted">{lastActivity}</span>
      )}
    </span>
    {isDefined(preview) && (
      <span className="inbox-thread-preview muted">{preview}</span>
    )}
  </span>
);
