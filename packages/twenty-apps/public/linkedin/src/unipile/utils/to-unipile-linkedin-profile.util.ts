import { isBoolean, isObject, isString } from '@sniptt/guards';
import { type GetUserProfileResponse } from '@unipile/sdk';

import {
  type UnipileLinkedinNetworkDistance,
  type UnipileLinkedinProfile,
} from 'src/unipile/types/unipile-linkedin-profile.type';

const LINKEDIN_NETWORK_DISTANCES: UnipileLinkedinNetworkDistance[] = [
  'SELF',
  'FIRST_DEGREE',
  'SECOND_DEGREE',
  'THIRD_DEGREE',
  'OUT_OF_NETWORK',
];

const readBoolean = (value: object, key: string): boolean | undefined => {
  const field: unknown = Reflect.get(value, key);

  return isBoolean(field) ? field : undefined;
};

const readString = (value: object, key: string): string | undefined => {
  const field: unknown = Reflect.get(value, key);

  return isString(field) ? field : undefined;
};

const toRelationRequest = (
  value: unknown,
): NonNullable<UnipileLinkedinProfile['specifics']>['relation_request'] => {
  if (!isObject(value)) {
    return undefined;
  }

  const type = readString(value, 'type');
  const id = readString(value, 'id');

  return (type === 'sent' || type === 'received') && isString(id)
    ? { type, id }
    : undefined;
};

// specifics is a union over every provider, so LinkedIn fields are read one by one
export const toUnipileLinkedinProfile = (
  profile: GetUserProfileResponse,
): UnipileLinkedinProfile => {
  const specifics: unknown = profile.specifics;
  const networkDistance = isObject(specifics)
    ? LINKEDIN_NETWORK_DISTANCES.find(
        (distance) => distance === readString(specifics, 'network_distance'),
      )
    : undefined;

  return {
    id: profile.id,
    display_name: profile.display_name,
    public_identifier: profile.public_identifier,
    profile_url: profile.profile_url,
    public_picture_url: profile.public_picture_url,
    first_name: profile.first_name,
    last_name: profile.last_name,
    description: profile.description,
    specifics: isObject(specifics)
      ? {
          network_distance: networkDistance,
          relation_request: toRelationRequest(
            Reflect.get(specifics, 'relation_request'),
          ),
          notify_visit_token: readString(specifics, 'notify_visit_token'),
          can_send_inmail: readBoolean(specifics, 'can_send_inmail'),
          is_premium: readBoolean(specifics, 'is_premium'),
          is_open_profile: readBoolean(specifics, 'is_open_profile'),
        }
      : undefined,
  };
};
