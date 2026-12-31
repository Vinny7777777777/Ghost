import React from 'react';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyIndicator,
  LoadingIndicator,
} from '@tryghost/shade/components';
import { Box, Container } from '@tryghost/shade/primitives';
import { ListPage } from '@tryghost/shade/page-templates';
import { PageHeader } from '@tryghost/shade/patterns';
import { AdminLink } from '@/shared/admin-link';
import { useContentHealth } from '@tryghost/admin-x-framework/api/content-health';
import type {
  ContentHealthCheck,
  ContentHealthPost,
  ContentHealthSummary,
} from '@tryghost/admin-x-framework/api/content-health';

const gradeVariants: Record<string, 'success' | 'default' | 'warning' | 'destructive'> = {
  A: 'success',
  B: 'success',
  C: 'default',
  D: 'warning',
  F: 'destructive',
};

const gradeVariant = (grade: string) => gradeVariants[grade] ?? 'default';

const ScoreCard: React.FC<{ summary: ContentHealthSummary }> = ({ summary }) => {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-6 p-6">
        <div className="flex min-w-24 flex-col items-center">
          <span className="text-5xl leading-none font-semibold" data-testid="content-health-score">
            {summary.score}
          </span>
          <span className="mt-1 text-xs tracking-wide text-muted-foreground uppercase">
            out of 100
          </span>
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge data-testid="content-health-grade" variant={gradeVariant(summary.grade)}>
              Grade {summary.grade}
            </Badge>
            <span className="text-sm text-muted-foreground">
              Across {summary.posts_analyzed} {summary.posts_analyzed === 1 ? 'post' : 'posts'}
            </span>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Each post is scored on the signals that decide how it shows up in search results and
            social cards. Fix the posts at the bottom of the list first.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

const CheckCard: React.FC<{ check: ContentHealthCheck }> = ({ check }) => {
  const clear = check.failing === 0;

  return (
    <div className="rounded-lg border border-border/60 p-4">
      <p className="text-sm font-medium">{check.label}</p>
      <p className={`mt-1 text-sm ${clear ? 'text-muted-foreground' : 'text-foreground'}`}>
        {clear ? 'All good' : `${check.failing} to fix`}
      </p>
    </div>
  );
};

const PostRow: React.FC<{ post: ContentHealthPost }> = ({ post }) => {
  return (
    <li className="flex items-center gap-4 px-6 py-3" data-testid="content-health-post">
      <Badge className="min-w-8 justify-center" variant={gradeVariant(post.grade)}>
        {post.score}
      </Badge>
      <div className="min-w-0 flex-1">
        <AdminLink
          className="block truncate font-medium hover:underline"
          to={`/editor/post/${post.id}`}
        >
          {post.title}
        </AdminLink>
        <p className="truncate text-sm text-muted-foreground">
          {post.issues.map(issue => issue.problem).join(' · ')}
        </p>
      </div>
      {post.status !== 'published' && (
        <Badge shape="pill" variant="secondary">
          Draft
        </Badge>
      )}
    </li>
  );
};

const ContentHealth: React.FC = () => {
  const { data, isLoading } = useContentHealth();
  const summary = data?.content_health[0] ?? null;

  return (
    <Box className="size-full">
      <Container className="relative flex h-full flex-col" size="page">
        <ListPage data-testid="content-health-page">
          <ListPage.Header className="max-sm:pt-5!">
            <PageHeader blurredBackground={false} sticky={false}>
              <PageHeader.Left>
                <PageHeader.Title>
                  Content health
                  <PageHeader.Description>
                    How well each post is set up for search results and social sharing.
                  </PageHeader.Description>
                </PageHeader.Title>
              </PageHeader.Left>
            </PageHeader>
          </ListPage.Header>

          <div className="flex-1 overflow-y-auto px-4 pb-10 md:px-8">
            {isLoading && (
              <div className="flex h-40 items-center justify-center">
                <LoadingIndicator size="md" />
              </div>
            )}

            {!isLoading && !summary && (
              <EmptyIndicator
                description="Publish or draft a post and it will show up here."
                title="Nothing to audit yet"
              />
            )}

            {summary && (
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
                <ScoreCard summary={summary} />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {summary.checks.map(check => (
                    <CheckCard key={check.key} check={check} />
                  ))}
                </div>

                <Card className="pb-0">
                  <CardHeader>
                    <CardTitle>Posts to fix</CardTitle>
                    <CardDescription>Lowest scoring first.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <ul className="divide-y divide-border border-t border-border/60">
                      {summary.posts.map(post => (
                        <PostRow key={post.id} post={post} />
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </ListPage>
      </Container>
    </Box>
  );
};

export default ContentHealth;
