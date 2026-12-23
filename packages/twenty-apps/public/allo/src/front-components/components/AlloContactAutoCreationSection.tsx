import { t } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';

import { ALLO_CONTACT_CREATION_POLICY } from 'src/constants/allo-application-variables.constant';
import { AlloContactAutoCreationIcon } from 'src/front-components/components/AlloContactAutoCreationIcon';
import { SettingsRadioCard } from 'src/front-components/components/SettingsRadioCard';
import { type AlloContactCreationPolicy } from 'src/types/allo-contact-creation-policy.type';

type AlloContactAutoCreationSectionProps = {
  policy: AlloContactCreationPolicy;
  onChange: (policy: AlloContactCreationPolicy) => void;
};

export const AlloContactAutoCreationSection = ({
  policy,
  onChange,
}: AlloContactAutoCreationSectionProps) => (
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
          value: ALLO_CONTACT_CREATION_POLICY.outboundAndInbound,
          cardMedia: (
            <AlloContactAutoCreationIcon isOutgoingActive isIncomingActive />
          ),
          title: t('Outgoing and incoming'),
          description: t('People your team called and received calls from.'),
        },
        {
          value: ALLO_CONTACT_CREATION_POLICY.outbound,
          cardMedia: (
            <AlloContactAutoCreationIcon
              isOutgoingActive
              isIncomingActive={false}
            />
          ),
          title: t('Outgoing'),
          description: t('People your team called.'),
        },
        {
          value: ALLO_CONTACT_CREATION_POLICY.none,
          cardMedia: (
            <AlloContactAutoCreationIcon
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
