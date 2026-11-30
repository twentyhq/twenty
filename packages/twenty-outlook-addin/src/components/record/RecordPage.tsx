import { IconButton } from 'twenty-ui/components/input';
import { IconExternalLink, IconMail, IconPhone } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';

import { useAsyncData } from '../../hooks/useAsyncData';
import { i18n } from '../../shared/i18n';
import { type RecordPageTarget } from '../../types/RecordPageTarget';
import { type RecordSummary } from '../../types/RecordSummary';
import { formatAddedDate } from '../../utils/formatAddedDate';
import { fetchRecordDetails } from '../../utils/records/fetchRecordDetails';
import { getRecordUrl } from '../../utils/records/getRecordUrl';
import { FieldIcon } from './FieldIcon';
import { RecordAvatar } from './RecordAvatar';
import { RecordChip } from './RecordChip';
import { RecordFieldRow } from './RecordFieldRow';

type RecordPageProps = {
  target: RecordPageTarget;
  frontendUrl: string;
  onOpenRecord: (record: RecordSummary) => void;
};

// Mirrors a Twenty record page: identifier bar, field rows, then related records
export const RecordPage = ({
  target,
  frontendUrl,
  onOpenRecord,
}: RecordPageProps) => {
  const details = useAsyncData(`${target.objectName}/${target.recordId}`, () =>
    fetchRecordDetails(target),
  );

  if (details === null || details.status === 'loading') {
    return (
      <div className="record-page-status" role="status">
        <Loader />
      </div>
    );
  }

  if (details.status === 'failed') {
    return (
      <p className="error-message record-page-status" role="alert">
        {details.errorMessage}
      </p>
    );
  }

  const { summary, createdAt, emails, phones, fields, relations } =
    details.data;

  return (
    <article className="record-page" aria-label={summary.label}>
      <header className="record-identifier">
        <RecordAvatar record={summary} size="xl" />
        <div className="record-identifier-text">
          <h2>{summary.label}</h2>
          <span className="muted">
            {createdAt === null
              ? summary.objectLabel
              : `${summary.objectLabel} · ${formatAddedDate(createdAt)}`}
          </span>
        </div>
      </header>
      <div className="record-page-actions">
        {emails.length > 0 && (
          <IconButton
            nativeButton={false}
            role="link"
            render={<a href={`mailto:${emails[0]}`} />}
            variant="outline"
            size="sm"
            aria-label={i18n._('Email {email}', { email: emails[0] })}
            tooltip={emails[0]}
          >
            <IconMail />
          </IconButton>
        )}
        {phones.length > 0 && (
          <IconButton
            nativeButton={false}
            role="link"
            render={<a href={`tel:${phones[0].replaceAll(' ', '')}`} />}
            variant="outline"
            size="sm"
            aria-label={i18n._('Call {phone}', { phone: phones[0] })}
            tooltip={phones[0]}
          >
            <IconPhone />
          </IconButton>
        )}
        <IconButton
          nativeButton={false}
          role="link"
          render={
            <a
              href={getRecordUrl({
                frontendUrl,
                objectName: summary.objectName,
                recordId: summary.id,
              })}
              target="_blank"
              rel="noreferrer"
            />
          }
          variant="outline"
          size="sm"
          aria-label={i18n._('Open in Twenty')}
          tooltip={i18n._('Open in Twenty')}
        >
          <IconExternalLink />
        </IconButton>
      </div>
      {fields.length > 0 && (
        <section className="record-fields" aria-label={i18n._('Fields')}>
          {fields.map((field) => (
            <RecordFieldRow
              key={field.name}
              field={field}
              onOpenRecord={onOpenRecord}
            />
          ))}
        </section>
      )}
      {relations.map((relation) => (
        <section
          key={relation.name}
          className="record-relation"
          aria-label={relation.label}
        >
          <h3>
            <FieldIcon iconName={relation.icon} />
            <span>{relation.label}</span>
            <span className="muted">{relation.records.length}</span>
          </h3>
          <div className="record-relation-chips">
            {relation.records.map((record) => (
              <RecordChip
                key={record.id}
                record={record}
                onOpen={onOpenRecord}
              />
            ))}
          </div>
        </section>
      ))}
    </article>
  );
};
