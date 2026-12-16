export type UnipileUser = {
  id: string;
  display_name: string;
  public_identifier?: string;
  profile_url?: string;
  public_picture_url?: string;
  private_picture_download_url?: string;
  first_name?: string;
  last_name?: string;
  specifics?: object | null;
};
