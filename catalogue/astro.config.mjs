// @ts-check
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
    // The previews read the theme and the mode from the address.
    output: 'server',
    adapter: node({ mode: 'standalone' }),
    devToolbar: { enabled: false },
    security: {
        // As strict as the projects that use the library: no inline styles or scripts.
        csp: {
            directives: [
                "default-src 'self'",
                "img-src 'self' data:",
                "object-src 'none'",
                "base-uri 'none'",
                "form-action 'self'",
                "frame-src 'self'",
            ],
        },
    },
    vite: {
        plugins: [tailwindcss()],
        resolve: { tsconfigPaths: true },
        // It looks for its languages in its own folder, so it cannot be put inside another file.
        ssr: { external: ['prismjs'] },
        // The CSP does not let a small font travel inside the CSS.
        build: { assetsInlineLimit: 0 },
    },
});
