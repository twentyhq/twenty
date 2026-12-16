import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { LegacyInboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel.dto';
import { InboxChannelFieldsResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-channel-fields.resolver';

@MetadataResolver(() => LegacyInboxChannelDTO)
export class LegacyInboxChannelResolver extends InboxChannelFieldsResolver {}
