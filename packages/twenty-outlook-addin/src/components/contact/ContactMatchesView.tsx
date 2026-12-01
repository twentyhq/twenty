import { isNonEmptyString } from '@sniptt/guards';
import { Button } from 'twenty-ui/primitives/input';
import { IconSparkles, IconUser } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { isDefined } from 'twenty-shared/utils';

import { useAsyncData } from '../../hooks/useAsyncData';
import { i18n } from '../../shared/i18n';
import { type EmailContact } from '../../types/OpenEmail';
import { type RecordSummary } from '../../types/RecordSummary';
import { findContactMatches } from '../../utils/records/findContactMatches';
import { EmptyState } from '../EmptyState';
import { RecordPage } from '../record/RecordPage';
import { RecordRow } from '../record/RecordRow';
import { LoadError } from '../LoadError';

type ContactMatchesViewProps = {
  contact: Pick<EmailContact, 'emailAddress' | 'displayName'>;
  frontendUrl: string;
  onOpenRecord: (record: RecordSummary) => void;
  isAssistantBusy: boolean;
  onAskAssistant: (prompt: string) => void;
};

export const ContactMatchesView = ({
  contact,
  frontendUrl,
  onOpenRecord,
  isAssistantBusy,
  onAskAssistant,
}: ContactMatchesViewProps) => {
  const { emailAddress } = contact;
  const matches = useAsyncData({
    key: emailAddress,
    load: () => findContactMatches(emailAddress),
  });

  if (!isDefined(matches) || matches.status === 'loading') {
    return (
      <div className="record-page-status" role="status">
        <Loader />
      </div>
    );
  }

  if (matches.status === 'failed') {
    return (
      <LoadError errorMessage={matches.errorMessage} onRetry={matches.retry} />
    );
  }

  const { people, companies } = matches.data;

  if (people.length === 1) {
    return (
      <RecordPage
        target={{ objectName: 'person', recordId: people[0].id }}
        frontendUrl={frontendUrl}
        onOpenRecord={onOpenRecord}
      />
    );
  }

  if (people.length > 1) {
    return (
      <section className="contact-matches">
        <p className="muted">
          {i18n._('Several contacts use {emailAddress}.', { emailAddress })}
        </p>
        {people.map((person) => (
          <RecordRow key={person.id} record={person} onOpen={onOpenRecord} />
        ))}
      </section>
    );
  }

  const notFoundNotice = (
    <p className="muted contact-not-found">
      {i18n._('{emailAddress} is not a contact in Twenty yet.', {
        emailAddress,
      })}
    </p>
  );

  const askAssistantButton = (
    <Button
      variant="outline"
      size="sm"
      startIcon={<IconSparkles />}
      disabled={isAssistantBusy}
      onClick={() =>
        onAskAssistant(
          // The address stays in the context block, where the email is marked as untrusted data
          i18n._(
            'Add the person I am emailing with in this email to Twenty as a contact, linked to their company.',
          ),
        )
      }
    >
      {i18n._('Ask the assistant to add them')}
    </Button>
  );

  const companyNotice = (
    <>
      {notFoundNotice}
      <div className="contact-ask">{askAssistantButton}</div>
    </>
  );

  if (companies.length === 1) {
    return (
      <section className="contact-matches">
        {companyNotice}
        <RecordPage
          target={{ objectName: 'company', recordId: companies[0].id }}
          frontendUrl={frontendUrl}
          onOpenRecord={onOpenRecord}
        />
      </section>
    );
  }

  if (companies.length > 1) {
    return (
      <section className="contact-matches">
        {companyNotice}
        {companies.map((company) => (
          <RecordRow key={company.id} record={company} onOpen={onOpenRecord} />
        ))}
      </section>
    );
  }

  return (
    <div className="contact-empty">
      <EmptyState
        icon={<IconUser />}
        title={
          isNonEmptyString(contact.displayName)
            ? contact.displayName
            : emailAddress
        }
        description={i18n._('{emailAddress} is not a contact in Twenty yet.', {
          emailAddress,
        })}
      />
      {askAssistantButton}
    </div>
  );
};
