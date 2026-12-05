import type { MetadataRoute } from 'next';

// AI training and SEO-tool crawlers: they cost bandwidth and bring no viewers.
const BLOCKED_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'CCBot',
  'Bytespider',
  'Amazonbot',
  'meta-externalagent',
  'PerplexityBot',
  'Google-Extended',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'DataForSeoBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: BLOCKED_BOTS, disallow: '/' },
      // Search engines stay welcome on pages, not on API routes.
      { userAgent: '*', allow: '/', disallow: '/api/' },
    ],
  };
}
