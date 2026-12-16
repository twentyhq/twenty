import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { LegacyInboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-thread.dto';
import { InboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread.resolver';

@MetadataResolver(() => LegacyInboxThreadDTO)
export class LegacyInboxThreadResolver extends InboxThreadResolver {}
