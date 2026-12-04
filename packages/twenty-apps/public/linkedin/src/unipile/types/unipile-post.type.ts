export type UnipilePost = {
  id: string;
  share_url: string;
  created_at: string;
  user_reacted: boolean | string;
  permissions: { can_react: boolean };
};
