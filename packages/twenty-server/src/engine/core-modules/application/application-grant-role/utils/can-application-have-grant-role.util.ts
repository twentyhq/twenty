import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

export const canApplicationHaveGrantRole = ({
  flatApplication,
  workspaceCustomApplicationId,
}: {
  flatApplication: Pick<FlatApplication, 'id'>;
  workspaceCustomApplicationId: string;
}): boolean => flatApplication.id !== workspaceCustomApplicationId;
