/** Invented customers, for the Combobox that asks the server. */
import type { APIRoute } from 'astro';
import { repairs } from '@/screens/repairs';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
    const query = (url.searchParams.get('q') ?? '').toLowerCase();
    await new Promise((done) => setTimeout(done, 400));
    if (query === 'fail') return new Response(null, { status: 503 });
    const found = repairs
        .map(({ customer, email }) => ({ value: email, label: customer, hint: email }))
        .filter(({ label, hint }) => `${label} ${hint}`.toLowerCase().includes(query));
    return Response.json(found.slice(0, 20));
};
