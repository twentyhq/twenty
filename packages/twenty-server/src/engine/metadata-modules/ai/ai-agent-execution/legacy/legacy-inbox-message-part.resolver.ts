import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { LegacyInboxMessagePartDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message-part.dto';
import { InboxMessagePartResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message-part.resolver';

@MetadataResolver(() => LegacyInboxMessagePartDTO)
export class LegacyInboxMessagePartResolver extends InboxMessagePartResolver {}
