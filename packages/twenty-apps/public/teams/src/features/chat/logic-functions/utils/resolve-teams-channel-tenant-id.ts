import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

type TeamsChannelTenantIdResolution =
  { success: true; tenantId: string } | { success: false; error: string };

export const resolveTeamsChannelTenantId = ({
  channelTenantId,
  heldTenantIds,
}: {
  channelTenantId: string | undefined;
  heldTenantIds: string[];
}): TeamsChannelTenantIdResolution => {
  if (!isNonEmptyArray(heldTenantIds)) {
    return {
      success: false,
      error:
        'No Microsoft organization is connected to this workspace for Teams chat. Add a workspace connection in the Teams app settings.',
    };
  }

  if (isNonEmptyString(channelTenantId)) {
    return heldTenantIds.includes(channelTenantId)
      ? { success: true, tenantId: channelTenantId }
      : {
          success: false,
          error:
            'This channel belongs to a Microsoft organization that is not connected to this workspace.',
        };
  }

  if (heldTenantIds.length === 1) {
    return { success: true, tenantId: heldTenantIds[0] };
  }

  return {
    success: false,
    error:
      'This workspace is connected to several Microsoft organizations, so a channel ID alone does not say which one to use. Paste the channel link from Teams instead.',
  };
};
