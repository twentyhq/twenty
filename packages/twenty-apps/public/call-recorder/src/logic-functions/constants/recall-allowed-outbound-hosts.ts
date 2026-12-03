export const RECALL_ALLOWED_OUTBOUND_HOSTS = [
  'us-west-2.recall.ai',
  'us-east-1.recall.ai',
  'eu-central-1.recall.ai',
  'ap-northeast-1.recall.ai',
  // Media and transcript download URLs; the us-west-2 bucket has no region prefix.
  'recallai-production-bot-data.s3.amazonaws.com',
  'us-east-1-recallai-production-bot-data.s3.amazonaws.com',
  'eu-central-1-recallai-production-bot-data.s3.amazonaws.com',
  'ap-northeast-1-recallai-production-bot-data.s3.amazonaws.com',
];
