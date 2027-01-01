import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { AIRCALL_CONTACT_CREATION_POLICY } from 'src/constants/aircall-contact-creation-policy.constant';
import { AircallContactAutoCreationIcon } from 'src/front-components/components/AircallContactAutoCreationIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';

type AircallContactAutoCreationSectionProps = {
  policy: AircallContactCreationPolicy;
  onChange: (policy: AircallContactCreationPolicy) => void;
};

export const AircallContactAutoCreationSection = ({
  policy,
  onChange,
}: AircallContactAutoCreationSectionProps) => (
  <Section.Root>
    <Section.Header
      title={t('Contact auto-creation')}
      description={t(
        'Automatically create People records for the phone numbers your team talks to',
      )}
    />
    <SettingsRadioCard
      value={policy}
      onChange={onChange}
      options={[
        {
          value: AIRCALL_CONTACT_CREATION_POLICY.outboundAndInbound,
          cardMedia: (
            <AircallContactAutoCreationIcon isOutgoingActive isIncomingActive />
          ),
          title: t('Outgoing and incoming'),
          description: t('People your team called and received calls from.'),
        },
        {
          value: AIRCALL_CONTACT_CREATION_POLICY.outbound,
          cardMedia: (
            <AircallContactAutoCreationIcon
              isOutgoingActive
              isIncomingActive={false}
            />
          ),
          title: t('Outgoing'),
          description: t('People your team called.'),
        },
        {
          value: AIRCALL_CONTACT_CREATION_POLICY.none,
          cardMedia: (
            <AircallContactAutoCreationIcon
              isOutgoingActive={false}
              isIncomingActive={false}
            />
          ),
          title: t('None'),
          description: t('Don’t auto-create contacts.'),
        },
      ]}
    />
  </Section.Root>
);
