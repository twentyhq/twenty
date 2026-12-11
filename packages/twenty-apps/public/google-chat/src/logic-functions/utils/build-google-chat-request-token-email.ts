// Google signs the events of an add-on Chat app as this per-project service agent
export const buildGoogleChatRequestTokenEmail = (projectNumber: string) =>
  `service-${projectNumber}@gcp-sa-gsuiteaddons.iam.gserviceaccount.com`;
