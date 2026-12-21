import { queryOptions, useQuery } from '@tanstack/react-query';
import { getFeedback, type GetFeedbackOutputType } from '../../functions/getFeedback.functions';
import { roots } from '../../lib/queryKeys';

export type FeedbackData = GetFeedbackOutputType;
export type FeedbackRow = FeedbackData['rows'][number];

export const UNTAGGED = 'Not yet tagged';

export const feedbackKeys = { all: roots.feedback, summary: () => [...roots.feedback, 'summary'] as const };

export const feedbackQuery = queryOptions({ queryKey: feedbackKeys.summary(), queryFn: () => getFeedback({ data: {} }) });

export function useFeedback() {
  return useQuery(feedbackQuery);
}
