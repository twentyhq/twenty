import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

// A user without a name shows their id or username, which is not a name to save
export const splitTelegramUserName = (
  user: Pick<UnipileUser, 'display_name' | 'specifics'>,
): { firstName: string; lastName: string } | undefined => {
  const name = getTelegramUserName(user);

  if (!/\p{L}/u.test(name)) {
    return undefined;
  }

  const [firstName = '', ...lastNameParts] = name.split(/\s+/);

  return { firstName, lastName: lastNameParts.join(' ') };
};
