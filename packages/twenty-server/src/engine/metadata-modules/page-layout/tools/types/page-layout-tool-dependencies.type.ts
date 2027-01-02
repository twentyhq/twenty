import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';

export type PageLayoutToolContext = {
  workspaceId: string;
  callingApplication?: ApplicationCallerOperation['callingApplication'];
  workspaceCustomApplicationId?: string;
};
