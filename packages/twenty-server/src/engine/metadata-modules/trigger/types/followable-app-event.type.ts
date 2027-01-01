import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';

export type FollowableAppEvent = {
  flatEventMetadata: FlatEventMetadata;
  applicationName: string;
  // Set when each occurrence happens on one connected account, which a follower must name
  connectedAccounts?: Pick<ConnectedAccountEntity, 'id' | 'name' | 'handle'>[];
};
