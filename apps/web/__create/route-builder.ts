import { Hono } from 'hono';
import type { Handler } from 'hono/types';
import updatedFetch from '../src/__create/fetch';

const API_BASENAME = '/api';
const api = new Hono();

if (globalThis.fetch) {
  globalThis.fetch = updatedFetch;
}

// Use Vite's import.meta.glob to statically import all route files at build time
// This ensures all routes are bundled and don't require filesystem access at runtime
const routeModules = import.meta.glob('../src/app/api/**/route.js', {
  eager: true,
}) as Record<string, Record<string, Handler>>;

// Helper function to transform file path to Hono route path
function getHonoPathFromGlobKey(globKey: string): string {
  // globKey is like "../src/app/api/trucks/route.js" or "../src/app/api/ai/feed/route.js"
  const relativePath = globKey
    .replace('../src/app/api', '')
    .replace('/route.js', '');

  if (!relativePath || relativePath === '') {
    return '/';
  }

  const parts = relativePath.split('/').filter(Boolean);
  const transformedParts = parts.map((segment) => {
    // Handle dynamic segments like [id] or [...slug]
    const match = segment.match(/^\[(\.{3})?([^\]]+)\]$/);
    if (match) {
      const [_, dots, param] = match;
      return dots === '...' ? `:${param}*` : `:${param}`;
    }
    return segment;
  });

  return '/' + transformedParts.join('/');
}

// Register all routes from the glob imports
function registerRoutes() {
  const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;

  // Sort by path length (longest first) for proper route matching
  const sortedKeys = Object.keys(routeModules).sort((a, b) => b.length - a.length);

  for (const globKey of sortedKeys) {
    const route = routeModules[globKey];
    const honoPath = getHonoPathFromGlobKey(globKey);

    for (const method of methods) {
      if (route[method]) {
        const handler: Handler = async (c) => {
          const params = c.req.param();
          return await route[method](c.req.raw, { params });
        };

        const methodLowercase = method.toLowerCase() as 'get' | 'post' | 'put' | 'delete' | 'patch';
        api[methodLowercase](honoPath, handler);
      }
    }
  }
}

// Register routes at module load time
registerRoutes();

export { api, API_BASENAME };
