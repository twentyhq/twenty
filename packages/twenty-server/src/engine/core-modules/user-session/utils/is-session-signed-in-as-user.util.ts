import { isNonEmptyString } from '@sniptt/guards';

export const isSessionSignedInAsUser = ({
  sessionUserId,
  userId,
}: {
  sessionUserId: string | undefined;
  userId: string;
}): boolean => isNonEmptyString(userId) && sessionUserId === userId;
