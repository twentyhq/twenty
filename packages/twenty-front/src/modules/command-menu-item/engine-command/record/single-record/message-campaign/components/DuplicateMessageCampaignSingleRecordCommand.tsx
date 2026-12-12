import { MESSAGE_CAMPAIGN_DUPLICATED_FIELD_NAMES } from 'twenty-shared/constants';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { appendCopySuffix, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { v4 } from 'uuid';

import { type MessageCampaign } from '@/activities/emails/types/MessageCampaign';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useLazyFindOneRecord } from '@/object-record/hooks/useLazyFindOneRecord';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const DuplicateMessageCampaignSingleRecordCommand = () => {
  const { selectedRecords } = useHeadlessCommandContextApi();

  const campaignId = selectedRecords[0]?.id;
  const navigateApp = useNavigateApp();

  const { findOneRecord: findCampaign } = useLazyFindOneRecord<MessageCampaign>(
    { objectNameSingular: StandardObjectNameSingular.MessageCampaign },
  );

  const { createOneRecord: createMessageCampaign } = useCreateOneRecord({
    objectNameSingular: StandardObjectNameSingular.MessageCampaign,
  });

  if (!isDefined(campaignId)) {
    throw new Error(
      doNotTranslate('Record ID is required to duplicate the campaign'),
    );
  }

  const handleExecute = async () => {
    // The selection only carries the fields of the current view, so the copy
    // reads the full record first.
    let campaign: MessageCampaign | undefined;

    await findCampaign({
      objectRecordId: campaignId,
      onCompleted: (record) => {
        campaign = record;
      },
    });

    const foundCampaign = campaign;

    if (!isDefined(foundCampaign)) {
      return;
    }

    const duplicatedCampaignId = v4();

    await createMessageCampaign({
      id: duplicatedCampaignId,
      name: appendCopySuffix(foundCampaign.name),
      ...Object.fromEntries(
        MESSAGE_CAMPAIGN_DUPLICATED_FIELD_NAMES.map((fieldName) => [
          fieldName,
          foundCampaign[fieldName],
        ]),
      ),
    });

    navigateApp(AppPath.RecordShowPage, {
      objectNameSingular: StandardObjectNameSingular.MessageCampaign,
      objectRecordId: duplicatedCampaignId,
    });
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} ready />;
};
