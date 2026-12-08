import { registerEnumType } from '@nestjs/graphql';

export enum FormFlashChatFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
}

registerEnumType(FormFlashChatFormType, {
  name: 'FormFlashChatFormType',
});
