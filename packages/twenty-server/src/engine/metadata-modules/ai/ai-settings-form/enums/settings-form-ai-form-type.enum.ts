import { registerEnumType } from '@nestjs/graphql';

export enum SettingsFormAiFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
  FIELD = 'FIELD',
  OBJECT = 'OBJECT',
}

registerEnumType(SettingsFormAiFormType, {
  name: 'SettingsFormAiFormType',
});
