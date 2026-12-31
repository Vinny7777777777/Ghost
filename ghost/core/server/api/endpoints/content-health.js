const models = require('../../models');
const {builder: f} = require('../../lib/filters');

/**
 * What we look at on every post. Weights are relative: the signals that decide
 * how a post performs in search results and social cards carry the most.
 */
const CHECKS = [
    {
        key: 'meta_description',
        label: 'Meta description',
        problem: 'Missing or poorly sized meta description',
        severity: 'error',
        weight: 3,
        passes: post => isBetween(post.related('posts_meta')?.get('meta_description'), 70, 160)
    },
    {
        key: 'feature_image',
        label: 'Feature image',
        problem: 'No feature image for social cards',
        severity: 'error',
        weight: 2,
        passes: post => Boolean(post.get('feature_image'))
    },
    {
        key: 'content',
        label: 'Length',
        problem: 'Shorter than 300 words',
        severity: 'error',
        weight: 2,
        passes: post => wordCount(post.get('plaintext')) >= 300
    },
    {
        key: 'title',
        label: 'Title length',
        problem: 'Title is not 30–60 characters',
        severity: 'warning',
        weight: 2,
        passes: post => isBetween(post.get('title'), 30, 60)
    },
    {
        key: 'excerpt',
        label: 'Excerpt',
        problem: 'No custom excerpt',
        severity: 'warning',
        weight: 1,
        passes: post => Boolean((post.get('custom_excerpt') || '').trim())
    },
    {
        key: 'internal_links',
        label: 'Internal links',
        problem: 'Links to no other post on the site',
        severity: 'warning',
        weight: 1,
        passes: post => internalLinkCount(post.get('html')) > 0
    },
    {
        key: 'headings',
        label: 'Subheadings',
        problem: 'No H2 or H3 subheadings',
        severity: 'warning',
        weight: 1,
        passes: post => /<h[23][\s>]/i.test(post.get('html') || '')
    },
    {
        key: 'tags',
        label: 'Tags',
        problem: 'Not tagged',
        severity: 'warning',
        weight: 1,
        passes: post => post.related('tags').length > 0
    }
];

function isBetween(value, min, max) {
    const length = (value || '').trim().length;

    return length >= min && length <= max;
}

function wordCount(plaintext) {
    return (plaintext || '').trim().split(/\s+/).filter(Boolean).length;
}

// Internal links are stored with the site URL replaced by `__GHOST_URL__`
function internalLinkCount(html) {
    return ((html || '').match(/<a\s[^>]*href=["'](__GHOST_URL__)?\//gi) || []).length;
}

function gradeFor(score) {
    if (score >= 90) {
        return 'A';
    }
    if (score >= 80) {
        return 'B';
    }
    if (score >= 70) {
        return 'C';
    }
    if (score >= 60) {
        return 'D';
    }

    return 'F';
}

function auditPost(post) {
    let earned = 0;
    let possible = 0;
    const issues = [];

    CHECKS.forEach((check) => {
        possible += check.weight;

        if (check.passes(post)) {
            earned += check.weight;
        } else {
            issues.push({
                key: check.key,
                problem: check.problem,
                severity: check.severity
            });
        }
    });

    const score = Math.round((earned / possible) * 100);

    return {
        id: post.get('id'),
        title: post.get('title') || '(Untitled)',
        slug: post.get('slug'),
        status: post.get('status'),
        updated_at: post.get('updated_at'),
        score,
        grade: gradeFor(score),
        issues
    };
}

function summarise(posts) {
    const analysed = posts.map(auditPost);

    const score = analysed.length
        ? Math.round(analysed.reduce((total, post) => total + post.score, 0) / analysed.length)
        : 0;

    return {
        score,
        grade: gradeFor(score),
        posts_analyzed: analysed.length,
        checks: CHECKS.map(check => ({
            key: check.key,
            label: check.label,
            problem: check.problem,
            severity: check.severity,
            failing: analysed.filter(post => post.issues.some(issue => issue.key === check.key)).length
        })),
        // Worst first, so the list reads as a to-do list
        posts: analysed.sort((a, b) => a.score - b.score)
    };
}

/** @type {import('@tryghost/api-framework').Controller} */
const controller = {
    docName: 'content_health',

    browse: {
        headers: {
            cacheInvalidate: false
        },
        // The audit reads posts, so anyone who may browse posts may audit them
        permissions: {
            docName: 'posts',
            method: 'browse'
        },
        validation: {},
        async query() {
            const posts = await models.Post.findAll({
                filter: f.and(
                    f.eq('type', 'post'),
                    f.in('status', ['draft', 'published'])
                ),
                limit: '500',
                order: 'updated_at DESC',
                columns: [
                    'id',
                    'title',
                    'slug',
                    'status',
                    'html',
                    'plaintext',
                    'feature_image',
                    'custom_excerpt',
                    'published_at',
                    'updated_at'
                ],
                withRelated: ['tags', 'posts_meta']
            });

            return summarise(posts);
        }
    }
};

module.exports = controller;
