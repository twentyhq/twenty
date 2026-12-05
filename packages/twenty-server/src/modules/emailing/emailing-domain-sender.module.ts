import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { EmailingDomainModule } from 'src/engine/core-modules/emailing-domain/emailing-domain.module';
import { UnsubscribeTopicEntity } from 'src/engine/core-modules/emailing-domain/unsubscribe-topic.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { EmailingDomainSenderService } from 'src/modules/emailing/services/emailing-domain-sender.service';
import { MessageSuppressionService } from 'src/modules/emailing/services/message-suppression.service';
import { UnsubscribeTopicService } from 'src/modules/emailing/services/unsubscribe-topic.service';

@Module({
  imports: [
    EmailingDomainModule,
    TypeOrmModule.forFeature([
      EmailingDomainEntity,
      MessageChannelEntity,
      UnsubscribeTopicEntity,
    ]),
  ],
  providers: [
    EmailingDomainSenderService,
    MessageSuppressionService,
    UnsubscribeTopicService,
    provideWorkspaceScopedRepository(EmailingDomainEntity),
    provideWorkspaceScopedRepository(UnsubscribeTopicEntity),
  ],
  exports: [
    EmailingDomainSenderService,
    MessageSuppressionService,
    UnsubscribeTopicService,
  ],
})
export class EmailingDomainSenderModule {}
