import { registerEnumType } from '@nestjs/graphql';

export enum SettingsFormAiFormType {
  VALIDATION_RULE = 'VALIDATION_RULE',
}

registerEnumType(SettingsFormAiFormType, {
  name: 'SettingsFormAiFormType',
});
