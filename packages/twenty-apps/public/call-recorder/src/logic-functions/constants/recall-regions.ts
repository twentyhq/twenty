export const RECALL_REGIONS: {
  label: string;
  value: string;
  mediaBucketHostname: string;
}[] = [
  {
    label: 'US West (us-west-2)',
    value: 'us-west-2',
    mediaBucketHostname:
      'us-west-2-recallai-production-bot-data.s3.amazonaws.com',
  },
  {
    label: 'US East (us-east-1)',
    value: 'us-east-1',
    // Recall's us-east-1 bucket is the only one without a region prefix.
    mediaBucketHostname: 'recallai-production-bot-data.s3.amazonaws.com',
  },
  {
    label: 'EU Frankfurt (eu-central-1)',
    value: 'eu-central-1',
    mediaBucketHostname:
      'eu-central-1-recallai-production-bot-data.s3.amazonaws.com',
  },
  {
    label: 'Asia Tokyo (ap-northeast-1)',
    value: 'ap-northeast-1',
    mediaBucketHostname:
      'ap-northeast-1-recallai-production-bot-data.s3.amazonaws.com',
  },
];
