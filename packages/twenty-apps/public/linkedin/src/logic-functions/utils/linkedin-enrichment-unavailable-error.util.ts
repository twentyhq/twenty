export class LinkedinEnrichmentUnavailableError extends Error {
  constructor() {
    super(
      'No connected LinkedIn account has enrichment turned on. Turn it on in the LinkedIn app settings.',
    );
    this.name = 'LinkedinEnrichmentUnavailableError';
  }
}
