import { IconUser } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { useContactAddress } from '../../hooks/useContactAddress';
import { usePageStack } from '../../hooks/usePageStack';
import { i18n } from '../../shared/i18n';
import { type EmailContact } from '../../types/OpenEmail';
import { EmptyState } from '../EmptyState';
import { BackBar } from '../navigation/BackBar';
import { RecordPage } from '../record/RecordPage';
import { ContactMatchesView } from './ContactMatchesView';

type ContactTabProps = {
  frontendUrl: string;
  isAssistantBusy: boolean;
  onAskAssistant: (prompt: string) => void;
};

type ContactViewProps = ContactTabProps & {
  contact: EmailContact;
};

const ContactView = ({
  contact,
  frontendUrl,
  isAssistantBusy,
  onAskAssistant,
}: ContactViewProps) => {
  const { currentPage, openPage, goBack } = usePageStack();
  const openRecord = ({ objectName, id }: { objectName: string; id: string }) =>
    openPage({ objectName, recordId: id });

  return (
    <div className="contact-tab">
      {isDefined(currentPage) && (
        <>
          <BackBar onBack={goBack} />
          <div className="tab-scroll">
            <RecordPage
              key={`${currentPage.objectName}/${currentPage.recordId}`}
              target={currentPage}
              frontendUrl={frontendUrl}
              onOpenRecord={openRecord}
            />
          </div>
        </>
      )}
      {/* Kept mounted behind opened records, so going back does not reload the contact */}
      <div className="tab-scroll" hidden={isDefined(currentPage)}>
        <ContactMatchesView
          contact={contact}
          frontendUrl={frontendUrl}
          onOpenRecord={openRecord}
          isAssistantBusy={isAssistantBusy}
          onAskAssistant={onAskAssistant}
        />
      </div>
    </div>
  );
};

export const ContactTab = (props: ContactTabProps) => {
  const contact = useContactAddress();

  if (!isDefined(contact)) {
    return (
      <EmptyState
        icon={<IconUser />}
        title={i18n._('Contact')}
        description={i18n._('Open an email to see who it is from.')}
      />
    );
  }

  // Keyed by address: a pinned pane moving to another email starts over at its contact
  return (
    <ContactView key={contact.emailAddress} contact={contact} {...props} />
  );
};
