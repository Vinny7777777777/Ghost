import { createQuery } from '../utils/api/hooks';

export type ContentHealthIssue = {
  key: string;
  problem: string;
  severity: 'error' | 'warning';
};

export type ContentHealthPost = {
  id: string;
  title: string;
  slug: string;
  status: string;
  updated_at: string;
  score: number;
  grade: string;
  issues: ContentHealthIssue[];
};

export type ContentHealthCheck = {
  key: string;
  label: string;
  problem: string;
  severity: 'error' | 'warning';
  failing: number;
};

export type ContentHealthSummary = {
  score: number;
  grade: string;
  posts_analyzed: number;
  checks: ContentHealthCheck[];
  posts: ContentHealthPost[];
};

export type ContentHealthResponseType = {
  content_health: ContentHealthSummary[];
};

const dataType = 'ContentHealthResponseType';

export const useContentHealth = createQuery<ContentHealthResponseType>({
  dataType,
  path: '/content_health/',
});
