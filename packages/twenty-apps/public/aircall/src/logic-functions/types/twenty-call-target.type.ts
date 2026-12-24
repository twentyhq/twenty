export type TwentyCallTarget = {
  id: string;
  callId: string;
  targetPersonId: string | null;
  targetCompanyId: string | null;
  targetOpportunityId: string | null;
  isAutomaticallyAssigned: true;
  isManuallyAssigned: false;
};
