export type LinkedinPersonEnrichmentField = 'jobTitle' | 'email' | 'phone';

export type LinkedinPersonEnrichmentStatus =
  | 'ENRICHED'
  | 'NO_EMPTY_FIELD'
  | 'NO_NEW_DATA'
  | 'NO_LINKEDIN_PROFILE'
  | 'NOT_FOUND'
  | 'LOOKUP_LIMIT_REACHED'
  | 'NOT_PROCESSED'
  | 'FAILED';

export type LinkedinPersonEnrichmentResult = {
  personId: string;
  status: LinkedinPersonEnrichmentStatus;
  updatedFields: LinkedinPersonEnrichmentField[];
};

export type LinkedinPeopleEnrichmentSummary = {
  enrichedCount: number;
  results: LinkedinPersonEnrichmentResult[];
};
