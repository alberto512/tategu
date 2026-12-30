import { defineMiddleware } from 'astro:middleware';

/** With `?still`, a preview is a picture of itself: a page may have a hundred, and none runs. */
export const onRequest = defineMiddleware(async ({ url }, next) => {
    const response = await next();
    if (!url.searchParams.has('still')) return response;
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    return new Response(html, response);
});
