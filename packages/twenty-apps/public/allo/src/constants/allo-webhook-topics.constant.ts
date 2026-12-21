import { ALLO_CALL_ANSWERED_TOPIC } from 'src/constants/allo-call-answered-topic.constant';
import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_SUMMARY_UPDATED_TOPIC } from 'src/constants/allo-summary-updated-topic.constant';

export const ALLO_WEBHOOK_TOPICS = [
  ALLO_CALL_COMPLETED_TOPIC,
  ALLO_CALL_ANSWERED_TOPIC,
  ALLO_SUMMARY_UPDATED_TOPIC,
];
