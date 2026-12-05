import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export type UnipileLinkedinNetworkDistance =
  'SELF' | 'FIRST_DEGREE' | 'SECOND_DEGREE' | 'THIRD_DEGREE' | 'OUT_OF_NETWORK';

export type UnipileLinkedinProfile = UnipileUser & {
  description?: string;
  specifics?: {
    network_distance?: UnipileLinkedinNetworkDistance;
    relation_request?: { type: 'sent' | 'received'; id: string };
    notify_visit_token?: string;
    can_send_inmail?: boolean;
    is_premium?: boolean;
    is_open_profile?: boolean;
  };
};
