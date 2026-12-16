import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { LegacyInboxMessageDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message.dto';
import { InboxMessageResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message.resolver';

@MetadataResolver(() => LegacyInboxMessageDTO)
export class LegacyInboxMessageResolver extends InboxMessageResolver {}
