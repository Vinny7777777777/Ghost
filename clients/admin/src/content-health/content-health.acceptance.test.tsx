import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { fakeAdminEndpoint, fakeAdminStats, renderAdminApp } from '@test-utils/acceptance';

const missingMetaDescription = {
  key: 'meta_description',
  problem: 'Missing or poorly sized meta description',
  severity: 'error',
};

const summary = {
  score: 62,
  grade: 'D',
  posts_analyzed: 2,
  checks: [
    {
      key: 'meta_description',
      label: 'Meta description',
      problem: 'Missing or poorly sized meta description',
      severity: 'error',
      failing: 1,
    },
    {
      key: 'feature_image',
      label: 'Feature image',
      problem: 'No feature image for social cards',
      severity: 'error',
      failing: 0,
    },
  ],
  posts: [
    {
      id: '1',
      title: 'Notes from the road',
      slug: 'notes-from-the-road',
      status: 'published',
      updated_at: '2026-12-20T09:00:00.000Z',
      score: 23,
      grade: 'F',
      issues: [missingMetaDescription],
    },
    {
      id: '2',
      title: 'How we grew our newsletter',
      slug: 'how-we-grew-our-newsletter',
      status: 'draft',
      updated_at: '2026-12-01T09:00:00.000Z',
      score: 92,
      grade: 'A',
      issues: [],
    },
  ],
};

beforeEach(() => {
  fakeAdminStats.memberCount();
  fakeAdminStats.mrr();
  fakeAdminEndpoint('GET', /^\/content_health\//, { content_health: [summary] });
});

describe('Content health', () => {
  it('scores the site and lists the weakest posts first', async () => {
    await renderAdminApp('/content-health');

    await expect.element(page.getByRole('heading', { name: 'Content health' })).toBeVisible();
    await expect.element(page.getByTestId('content-health-score')).toHaveTextContent('62');
    await expect.element(page.getByTestId('content-health-grade')).toHaveTextContent('Grade D');
    await expect.element(page.getByText('Across 2 posts')).toBeVisible();

    const rows = page.getByTestId('content-health-post');
    await expect.element(rows.nth(0)).toHaveTextContent('Notes from the road');
    await expect.element(rows.nth(0)).toHaveTextContent('Missing or poorly sized meta description');
    await expect.element(rows.nth(1)).toHaveTextContent('How we grew our newsletter');
    await expect.element(rows.nth(1)).toHaveTextContent('Draft');

    // Each check card reports how many posts still fail it
    await expect.element(page.getByText('Meta description')).toBeVisible();
    await expect.element(page.getByText('1 to fix')).toBeVisible();
    await expect.element(page.getByText('All good')).toBeVisible();

    // A post links into the editor by id
    await expect
      .element(page.getByRole('link', { name: 'Notes from the road' }))
      .toHaveAttribute('href', '#/editor/post/1');
  });
});
