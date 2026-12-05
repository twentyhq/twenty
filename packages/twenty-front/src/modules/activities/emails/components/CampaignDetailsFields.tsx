import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import {
  CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT,
  CAMPAIGN_MAILBOX_PROVIDERS,
  CAMPAIGN_MAILBOX_SENDS_PER_MINUTE,
} from 'twenty-shared/constants';
import {
  type ConnectedAccountProvider,
  StandardObjectNameSingular,
  MessageChannelType,
  SettingsPath,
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
import { useMyMessageChannels } from '@/settings/accounts/hooks/useMyMessageChannels';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

const StyledWarningContainer = styled.div`
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const FROM_DROPDOWN_ID = 'campaign-composer-from-account';
const MAILBOX_SENDER_PROVIDERS: ReadonlySet<ConnectedAccountProvider> = new Set(
  CAMPAIGN_MAILBOX_PROVIDERS,
);
const UNSUBSCRIBE_TOPIC_DROPDOWN_ID = 'campaign-composer-unsubscribe-topic';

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
  const hasWorkspacePermission = useHasPermissionFlag(
    PermissionFlagType.WORKSPACE,
  );

  const openDropdownById = (dropdownId: string) =>
    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
  const { channels, hasLoaded: hasLoadedChannels } = useMyMessageChannels();
  const { accounts, hasLoaded: hasLoadedAccounts } = useMyConnectedAccounts({
    providers: MAILBOX_SENDER_PROVIDERS,
  });
  const hasLoadedSenders = hasLoadedChannels && hasLoadedAccounts;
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

  const sharedInboxHandles = channels
    .filter((channel) => channel.type === MessageChannelType.EMAIL_GROUP)
    .map((channel) => channel.connectedAccount?.handle)
    .filter(isDefined);

  // An address that is also a shared inbox keeps sending through its domain.
  const personalInboxHandles = filterConnectedAccountsAbleToSendEmail(accounts)
    .filter(
      (account) =>
        account.scope === 'USER' &&
        account.messageChannels.some(
          (channel) => channel.type === MessageChannelType.EMAIL,
        ) &&
        !sharedInboxHandles.some(
          (handle) => handle.toLowerCase() === account.handle.toLowerCase(),
        ),
    )
    .map((account) => account.handle);

  // Campaign addresses are stored lowercased, so options must match that.
  const ownSenderOptions: SelectOption<string>[] = [
    ...sharedInboxHandles.map((handle) => ({
      label: handle,
      value: handle.toLowerCase(),
      contextualText: t`Shared inbox`,
    })),
    ...personalInboxHandles.map((handle) => ({
      label: handle,
      value: handle.toLowerCase(),
      contextualText: t`Personal inbox`,
      description: t`Sends from your own inbox to up to ${CAMPAIGN_MAILBOX_DAILY_RECIPIENT_LIMIT} recipients a day, ${CAMPAIGN_MAILBOX_SENDS_PER_MINUTE} a minute at most. Bounces are not tracked.`,
    })),
  ];

  // Another member's inbox: shared inboxes are all listed above, and only the
  // owner can pick or send from a personal one.
  const isOtherMembersInbox =
    hasLoadedSenders &&
    isNonEmptyString(detailsState.fromAddress) &&
    !ownSenderOptions.some(
      (option) => option.value === detailsState.fromAddress,
    );

  const senderOptions: SelectOption<string>[] = isOtherMembersInbox
    ? [
        ...ownSenderOptions,
        {
          label: detailsState.fromAddress,
          value: detailsState.fromAddress,
          contextualText: t`Personal inbox`,
          description: t`Only its owner can send from a personal inbox.`,
          disabled: true,
        },
      ]
    : ownSenderOptions;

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
  const hasSenderOptions = senderOptions.length > 0;

  const addSharedInboxButton =
    sharedInboxHandles.length === 0 && hasWorkspacePermission
      ? {
          text: t`Add shared inbox`,
          Icon: IconPlus,
          onClick: () => navigateSettings(SettingsPath.NewEmailGroupChannel),
        }
      : undefined;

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
        hasLoadedSenders &&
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
