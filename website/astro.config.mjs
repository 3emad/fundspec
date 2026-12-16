import { defineConfig } from 'astro/config';

// The site is fully static: no adapter, no server, no runtime secrets.
// Spec text, schema and examples are read from the repository root at build
// time, so the dev server must be allowed to read one level above website/.
export default defineConfig({
  site: 'https://fundspec.org',
  output: 'static',
  // Pages are written as prose with inline links on their own source lines.
  // Astro 7's default ('jsx') drops the line break between text and an
  // element, which glues words together; `true` minifies without doing that.
  compressHTML: true,
  markdown: {
    // The spec page highlights JSON itself so that the same code path is used
    // for build-time and in-browser rendering.
    syntaxHighlight: false,
  },
  vite: {
    server: {
      fs: { allow: ['..'] },
    },
  },
});
