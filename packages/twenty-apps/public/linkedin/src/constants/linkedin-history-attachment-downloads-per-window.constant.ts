import { LINKEDIN_ATTACHMENT_DOWNLOADS_PER_WINDOW } from 'src/constants/linkedin-attachment-downloads-per-window.constant';

// The rest of the quota is kept for live messages
export const LINKEDIN_HISTORY_ATTACHMENT_DOWNLOADS_PER_WINDOW = Math.floor(
  LINKEDIN_ATTACHMENT_DOWNLOADS_PER_WINDOW * 0.9,
);
