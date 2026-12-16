import { Module } from '@nestjs/common';

import { EmailDocumentResolver } from 'src/engine/core-modules/email/resolvers/email-document.resolver';

@Module({
  providers: [EmailDocumentResolver],
})
export class EmailDocumentModule {}
