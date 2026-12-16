import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import uniqBy from 'lodash.uniqby';
import { useId } from 'react';
import {
  CAMPAIGN_INBOX_SEND_LIMITS,
  EMAIL_SENDING_PROVIDERS,
} from 'twenty-shared/constants';
import {
  ConnectedAccountProvider,
  SettingsPath,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconPlus } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { filterConnectedAccountsAbleToSendEmail } from '@/accounts/utils/filterConnectedAccountsAbleToSendEmail';
import { ComposerFieldRow } from '@/activities/components/ComposerFieldRow';
import { CampaignEnvelopeBox } from '@/activities/emails/components/CampaignEnvelopeBox';
import { CampaignMissingSenderBanner } from '@/activities/emails/components/CampaignMissingSenderBanner';
import { CampaignVariablePicker } from '@/activities/emails/components/CampaignVariablePicker';
import { useCampaignDetailsState } from '@/activities/emails/hooks/useCampaignDetailsState';
import { useUnsubscribeTopics } from '@/activities/emails/hooks/useUnsubscribeTopics';
import { type MessageCampaign } from '@/activities/emails/types/MessageCampaign';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { useMyConnectedAccounts } from '@/settings/accounts/hooks/useMyConnectedAccounts';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useLingui } from '@lingui/react/macro';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const StyledWarningContainer = styled.div`
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const FROM_DROPDOWN_ID = 'campaign-composer-from-account';
const UNSUBSCRIBE_TOPIC_DROPDOWN_ID = 'campaign-composer-unsubscribe-topic';
const SENDER_PROVIDERS = new Set(EMAIL_SENDING_PROVIDERS);

type CampaignDetailsFieldsProps = {
  campaign: MessageCampaign;
};

export const CampaignDetailsFields = ({
  campaign,
}: CampaignDetailsFieldsProps) => {
  const { t } = useLingui();
  const detailsState = useCampaignDetailsState({ campaign });
  const instanceId = useId();
  const listDropdownId = `campaign-list-picker-${instanceId}`;
  const { openDropdown } = useOpenDropdown();
  const navigateSettings = useNavigateSettings();
  const canAddSharedInbox = useHasPermissionFlag(PermissionFlagType.WORKSPACE);

  const openDropdownById = (dropdownId: string) =>
    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
  const { accounts, hasLoaded } = useMyConnectedAccounts({
    providers: SENDER_PROVIDERS,
  });
  const { unsubscribeTopics } = useUnsubscribeTopics();
  const { createOneRecord: createMessageList } = useCreateOneRecord({
    objectNameSingular: StandardObjectNameSingular.MessageList,
  });

  const handleCreateList = async (searchInput?: string) => {
    const listName = searchInput?.trim() ?? '';
    const createdList = await createMessageList({
      name: listName.length > 0 ? listName : t`Untitled list`,
    });

    if (isDefined(createdList)) {
      detailsState.setListId(createdList.id);
    }
  };

  const senderAccounts = filterConnectedAccountsAbleToSendEmail(
    accounts,
  ).filter((account) => account.messageChannels.length > 0);

  const sharedInboxOptions: SelectOption<string>[] = senderAccounts
    .filter(({ provider }) => provider === ConnectedAccountProvider.EMAIL_GROUP)
    .map(({ handle }) => ({
      label: handle,
      value: handle,
      contextualText: t`Shared inbox`,
    }));

  const { emailsPerDay, emailsPerMinute } = CAMPAIGN_INBOX_SEND_LIMITS;

  const personalInboxOptions: SelectOption<string>[] = senderAccounts
    .filter(({ provider }) => provider !== ConnectedAccountProvider.EMAIL_GROUP)
    .map(({ handle }) => ({
      label: handle,
      value: handle,
      contextualText: t`Personal inbox`,
      description: t`Sends up to ${emailsPerDay} emails a day, ${emailsPerMinute} a minute. Bounces are not tracked.`,
    }));

  const availableSenderOptions = uniqBy(
    [...sharedInboxOptions, ...personalInboxOptions],
    'value',
  );

  const isSenderUnavailable =
    hasLoaded &&
    isNonEmptyString(detailsState.fromAddress) &&
    !availableSenderOptions.some(
      (option) => option.value === detailsState.fromAddress,
    );

  const unavailableSenderOption: SelectOption<string> = {
    label: detailsState.fromAddress,
    value: detailsState.fromAddress,
    description: t`This inbox is not connected to your account.`,
    disabled: true,
  };

  const senderOptions = isSenderUnavailable
    ? [...availableSenderOptions, unavailableSenderOption]
    : availableSenderOptions;

  const addSharedInboxButton =
    canAddSharedInbox && sharedInboxOptions.length === 0
      ? {
          text: t`Add shared inbox`,
          Icon: IconPlus,
          onClick: () => navigateSettings(SettingsPath.NewEmailGroupChannel),
        }
      : undefined;

  const topicOptions: SelectOption<string>[] = unsubscribeTopics.map(
    (topic) => {
      const topicName = topic.name ?? t`Untitled topic`;

      return {
        label: topicName,
        value: topic.id,
        LeftComponent: (
          <Avatar
            colorSeed={topic.id}
            name={topicName}
            size="md"
            shape="circle"
          />
        ),
      };
    },
  );

  const hasTopicOptions = topicOptions.length > 0;
  const hasSenderOptions = availableSenderOptions.length > 0;

  const isSenderSelectDisabled =
    !isDefined(addSharedInboxButton) &&
    senderOptions.length <= 1 &&
    senderOptions.some((option) => option.value === detailsState.fromAddress);
  const isTopicSelectDisabled =
    topicOptions.length <= 1 &&
    topicOptions.some(
      (option) => option.value === detailsState.unsubscribeTopicId,
    );

  return (
    <CampaignEnvelopeBox
      onBlur={() => detailsState.flush()}
      below={
        hasLoaded &&
        !hasSenderOptions && (
          <StyledWarningContainer>
            <CampaignMissingSenderBanner />
          </StyledWarningContainer>
        )
      }
    >
      <ComposerFieldRow
        label={t`From`}
        onClick={
          isSenderSelectDisabled
            ? undefined
            : () => openDropdownById(FROM_DROPDOWN_ID)
        }
      >
        <Select
          dropdownId={FROM_DROPDOWN_ID}
          dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
          fullWidth
          variant="transparent"
          value={detailsState.fromAddress}
          options={senderOptions}
          emptyOption={{ label: t`Select a sender`, value: '' }}
          callToActionButton={addSharedInboxButton}
          onChange={detailsState.setFromAddress}
        />
      </ComposerFieldRow>
      <ComposerFieldRow
        label={t`To`}
        onClick={() => openDropdownById(listDropdownId)}
      >
        <FormSingleRecordPicker
          key={`list-${detailsState.draftResyncKey}`}
          dropdownId={listDropdownId}
          variant="transparent"
          objectNameSingulars={[StandardObjectNameSingular.MessageList]}
          defaultValue={detailsState.listId}
          onChange={detailsState.setListId}
          onCreate={handleCreateList}
        />
      </ComposerFieldRow>
      {hasTopicOptions && (
        <ComposerFieldRow
          label={t`Topic`}
          onClick={
            isTopicSelectDisabled
              ? undefined
              : () => openDropdownById(UNSUBSCRIBE_TOPIC_DROPDOWN_ID)
          }
        >
          <Select
            dropdownId={UNSUBSCRIBE_TOPIC_DROPDOWN_ID}
            dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
            fullWidth
            variant="transparent"
            value={detailsState.unsubscribeTopicId ?? ''}
            options={topicOptions}
            showIconInControl={false}
            emptyOption={{
              label: t`No topic`,
              value: '',
            }}
            onChange={(value) =>
              detailsState.setUnsubscribeTopicId(value === '' ? null : value)
            }
          />
        </ComposerFieldRow>
      )}
      <ComposerFieldRow label={t`Subject`} hasDivider={false}>
        <FormTextFieldInput
          key={`subject-${detailsState.draftResyncKey}`}
          ariaLabel={t`Subject`}
          placeholder={t`Add a subject`}
          defaultValue={detailsState.subject}
          onChange={detailsState.setSubject}
          VariablePicker={CampaignVariablePicker}
          enableTemplateVariableFallback
        />
      </ComposerFieldRow>
    </CampaignEnvelopeBox>
  );
};
