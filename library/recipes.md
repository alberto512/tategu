# Recipes

How the components go together in what most projects have. Read one when you are going to do it, and the page of each component in it for the rest of its props.

A page that reads its address or a form is drawn when it is asked for: it says `export const prerender = false`, or the project has `output: 'server'`. Without it Astro draws it once, and it does nothing.

- [The layout](#the-layout)
- [A list that is searched](#a-list-that-is-searched)
- [A form that the server checks](#a-form-that-the-server-checks)
- [One panel for all the rows](#one-panel-for-all-the-rows)
- [Parts that change without loading the page](#parts-that-change-without-loading-the-page)
- [With Astro's router](#with-astros-router)
- [A conversation](#a-conversation)
- [An assistant](#an-assistant)
- [Documentation, or a long article](#documentation-or-a-long-article)
- [A static site](#a-static-site)
- [Telling the server](#telling-the-server)
- [Taking something out, with undo](#taking-something-out-with-undo)
- [Moving something by hand](#moving-something-by-hand)
- [Several things at once](#several-things-at-once)
- [Lines that the server checks](#lines-that-the-server-checks)
- [Figures that follow what is written](#figures-that-follow-what-is-written)
- [An account](#an-account)
- [Several pages and a last check](#several-pages-and-a-last-check)
- [Who may do what](#who-may-do-what)
- [Asking for cookies](#asking-for-cookies)
- [A shop](#a-shop)
- [An overview](#an-overview)
- [A page that is watched](#a-page-that-is-watched)
- [Something that saves itself](#something-that-saves-itself)

## The layout

One for the application, with the messages of all of its pages. After something is saved the server goes to another page with `?saved`, and it says it there.

```astro
---
// src/layouts/App.astro
import '../styles/global.css';
import Hammer from '@lucide/astro/icons/hammer';
import Users from '@lucide/astro/icons/users';
import AppShell from 'tategu/AppShell.astro';
import Toast from 'tategu/Toast.astro';

const { title } = Astro.props;
const saved = Astro.url.searchParams.has('saved');
const items = [
    { label: 'Repairs', href: '/repairs', icon: Hammer },
    { label: 'Customers', href: '/customers', icon: Users },
];
---

<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
    </head>
    <body>
        <AppShell label="Main" skipLabel="Go to the content" menuLabel="Open the menu" closeLabel="Close" groups={[{ items }]}>
            <a slot="brand" href="/">Harbour workshop</a>
            <slot />
        </AppShell>
        <Toast label="Messages" closeLabel="Close" first={saved ? { text: 'Saved' } : undefined} />
    </body>
</html>
```

## A list that is searched

The page reads what to show from its address, and works without scripts. Filters only avoids loading it again. "There is nothing yet" and "nothing matches" are two different messages.

```astro
---
import Button from 'tategu/Button.astro';
import EmptyState from 'tategu/EmptyState.astro';
import Field from 'tategu/Field.astro';
import FilterMenu from 'tategu/FilterMenu.astro';
import Filters from 'tategu/Filters.astro';
import PageHeader from 'tategu/PageHeader.astro';
import Pagination from 'tategu/Pagination.astro';
import Table from 'tategu/Table.astro';
import App from '../layouts/App.astro';
import { countRepairs, findRepairs } from '../lib/repairs';

export const prerender = false;

const SIZE = 50;
const asked = Astro.url.searchParams;
const q = asked.get('q') ?? '';
const states = asked.getAll('state');
const page = Math.min(10_000, Math.max(1, Number.parseInt(asked.get('page') ?? '', 10) || 1));
const { rows, total } = await findRepairs({ q, states, from: (page - 1) * SIZE, size: SIZE });
const hasAny = total > 0 || (await countRepairs()) > 0;
const hrefOf = (to: number) => {
    const url = new URL(Astro.url);
    url.searchParams.set('page', String(to));
    url.searchParams.delete('saved');
    return url.pathname + url.search;
};
---

<App title="Repairs">
    <PageHeader title="Repairs"><Button slot="actions" variant="primary" href="/repairs/new">New repair</Button></PageHeader>
    {hasAny ? (
        <Fragment>
            <Filters results="repairs" summary={total === 1 ? '1 repair' : `${total} repairs`} submitLabel="Search" failText="The repairs did not arrive." retryLabel="Try again">
                <Field name="q" type="search" label="Search repairs" labelHidden placeholder="Search" value={q} />
                <FilterMenu id="state-menu" name="state" label="State" values={states} options={[{ value: 'late', label: 'Late' }, { value: 'ready', label: 'Ready' }]} clearLabel="Show all" />
            </Filters>
            <div class="mt-4" id="repairs">
                {rows.length > 0 ? (
                    <Fragment>
                        <Table label="Repairs" columns={[{ label: 'Piece' }, { label: 'Customer', secondary: true }, { label: 'Price', align: 'end' }]}>
                            {rows.map((row) => <tr><td><a class="tg-press" href={`/repairs/${row.id}`}>{row.piece}</a></td><td>{row.customer}</td><td>{row.price} €</td></tr>)}
                        </Table>
                        {total > SIZE && <Pagination class="mt-6" label="Pages" page={page} pages={Math.ceil(total / SIZE)} hrefOf={hrefOf} previousLabel="Previous" nextLabel="Next" pageLabel="Page" />}
                    </Fragment>
                ) : (
                    <EmptyState title="No repair matches"><Button slot="actions" href="/repairs">See all of them</Button></EmptyState>
                )}
            </div>
        </Fragment>
    ) : (
        <EmptyState title="No repairs yet">The first one appears here when a customer brings it.</EmptyState>
    )}
</App>
```

## A form that the server checks

The browser checks first, with the words of `invalidMessage`. The server checks again, and gives back what was written with its `error`, with the first one ready to be written again. When it is right it goes to another page, so that loading it again does not send it twice.

What is only asked with some answers goes in Fields with `when`, and its `shown` comes from the same `valueOf`. What is hidden is not sent: the server looks at it only when it was asked.

```astro
---
import DatePicker from 'tategu/DatePicker.astro';
import Field from 'tategu/Field.astro';
import Fields from 'tategu/Fields.astro';
import Notice from 'tategu/Notice.astro';
import PageHeader from 'tategu/PageHeader.astro';
import SaveBar from 'tategu/SaveBar.astro';
import App from '../layouts/App.astro';
import { userOf } from '../lib/account';
import { readRepair, saveRepair } from '../lib/repairs';

export const prerender = false;

// Only the ones of who is signed in: anybody can write another id in the address.
const repair = await readRepair(Astro.params.id, await userOf(Astro));
if (!repair) return new Response(null, { status: 404 });
const data = Astro.request.method === 'POST' ? await Astro.request.formData() : undefined;
const valueOf = (name: 'piece' | 'due') => String(data?.get(name) ?? repair[name]);
const errors: Record<string, string> = {};
let failed = false;

if (data) {
    if (!valueOf('piece').trim()) errors.piece = 'Write which piece it is';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valueOf('due'))) errors.due = 'Write a day, such as 8/1';
    if (Object.keys(errors).length === 0) {
        failed = !(await saveRepair(repair.id, { piece: valueOf('piece'), due: valueOf('due') }));
        if (!failed) return Astro.redirect('/repairs?saved');
    }
}
---

<App title={repair.piece}>
    <PageHeader title={repair.piece} back={{ href: '/repairs', label: 'Repairs' }} />
    {failed && <Notice class="mb-6" tone="danger">It could not be saved. What you wrote is still here: try again.</Notice>}
    <form class="max-w-lg" method="post">
        <Fields>
            <Field name="piece" label="Piece" required invalidMessage="Write which piece it is" value={valueOf('piece')} error={errors.piece} autofocus={Boolean(errors.piece)} />
            <DatePicker name="due" label="Due" required locale="en-GB" value={valueOf('due')} error={errors.due} autofocus={Boolean(errors.due)} openLabel="Choose a day" previousLabel="Previous month" nextLabel="Next month" invalidMessage="Write a day, such as 8/1" />
        </Fields>
        <SaveBar text="Not saved" saveLabel="Save changes" busyLabel="Saving" discardLabel="Discard" changed={Boolean(data)} />
    </form>
</App>
```

## One panel for all the rows

The panel is written once, and `fillForm` puts in it what was pressed. If something in it is not saved, `requestClose` asks before it is lost. Give to `data-repair` only what the form needs: it can be read in the page.

```astro
---
import Button from 'tategu/Button.astro';
import Field from 'tategu/Field.astro';
import Fields from 'tategu/Fields.astro';
import List from 'tategu/List.astro';
import Panel from 'tategu/Panel.astro';
import Row from 'tategu/Row.astro';

const { repairs } = Astro.props;
---

<List label="Repairs">
    {repairs.map((repair) => <Row title={repair.piece} detail={repair.customer} pressable data-repair={JSON.stringify({ id: repair.id, piece: repair.piece, customer: repair.customer })} />)}
</List>
<Panel id="repair" title="Repair" closeLabel="Close" unsaved={{ question: 'Leave without saving?', keep: 'Keep editing', discard: 'Discard' }}>
    <form id="repair-form">
        <input type="hidden" name="id" />
        <Fields><Field name="piece" label="Piece" required invalidMessage="Write which piece it is" /><Field name="customer" label="Customer" /></Fields>
    </form>
    <Button slot="actions" variant="primary" type="submit" form="repair-form" busyLabel="Saving" doneLabel="Saved">Save repair</Button>
</Panel>

<script>
    import { setButtonState } from 'tategu/scripts/button.ts';
    import { markSaved, openDialog, requestClose } from 'tategu/scripts/dialog.ts';
    import { fillForm } from 'tategu/scripts/form.ts';
    import { toast } from 'tategu/scripts/toast.ts';

    document.addEventListener('click', ({ target }) => {
        const row = target instanceof Element && target.closest<HTMLElement>('[data-repair]');
        const panel = document.querySelector<HTMLDialogElement>('#repair');
        const form = document.querySelector<HTMLFormElement>('#repair-form');
        if (!row || !panel || !form || (panel.open && !requestClose(panel))) return;
        const repair = JSON.parse(row.dataset.repair ?? '{}');
        fillForm(form, repair);
        const save = panel.querySelector<HTMLElement>('[type="submit"]');
        if (save) setButtonState(save, 'idle');
        const title = document.querySelector('#repair-title');
        if (title) title.textContent = repair.piece;
        // An `<li>` cannot have the focus back, and what is pressed in it can.
        openDialog(panel, row.querySelector<HTMLElement>('.tg-press') ?? row);
    });

    document.addEventListener('submit', async (event) => {
        const form = event.target as HTMLFormElement;
        // Not `form.id`: this form has a field called `id`.
        if (!form.matches('#repair-form')) return;
        event.preventDefault();
        const button = event.submitter as HTMLElement;
        const sent = new FormData(form);
        const repair = Object.fromEntries(sent);
        setButtonState(button, 'busy');
        const answer = await fetch(`/api/repairs/${repair.id}`, { method: 'PUT', body: sent }).catch(() => null);
        // Sent to the page to sign in, that answers well too: nothing was saved.
        const isSaved = answer?.ok && !answer.redirected;
        if (isSaved) {
            const row = [...document.querySelectorAll<HTMLElement>('[data-repair]')].find((one) => JSON.parse(one.dataset.repair ?? '{}').id === repair.id);
            const title = row?.querySelector('.tg-press');
            if (row) row.dataset.repair = JSON.stringify(repair);
            if (title) title.textContent = String(repair.piece);
        } else toast({ text: 'It could not be saved. Try again.', tone: 'danger' });
        // Another one may have been opened while this one was being saved.
        if (new FormData(form).get('id') !== repair.id) return;
        if (isSaved) markSaved(form, sent);
        setButtonState(button, isSaved ? 'done' : 'idle');
    });
</script>
```

## Parts that change without loading the page

A day is chosen, and its free hours change. The page already knows how to draw them from its address, so the script only asks for that address again and takes one part. It keeps the focus and what was moved inside, brings the styles and the scripts that the part needs, and leaves everything as it was when the answer does not arrive.

```astro
---
import DatePicker from 'tategu/DatePicker.astro';
import EmptyState from 'tategu/EmptyState.astro';
import Fields from 'tategu/Fields.astro';
import RadioGroup from 'tategu/RadioGroup.astro';
import { freeHours, fullDays } from '../lib/bookings';

export const prerender = false;

const day = Astro.url.searchParams.get('day') ?? '2027-01-08';
const [hours, full] = await Promise.all([freeHours(day), fullDays()]);
---

<form method="post">
    <Fields>
        <DatePicker name="day" label="Day" value={day} unavailable={full} locale="en-GB" openLabel="Choose a day" previousLabel="Previous month" nextLabel="Next month" invalidMessage="That day is full. Choose another one" />
        <div id="hours">
            {hours.length > 0 ? (
                <RadioGroup name="hour" label="Hour" variant="boxes" required invalidMessage="Choose an hour" options={hours.map((hour: string) => ({ value: hour, label: hour }))} />
            ) : (
                <EmptyState title="No free hours">Choose another day.</EmptyState>
            )}
        </div>
    </Fields>
</form>

<script>
    import { refreshParts } from 'tategu/scripts/refresh.ts';
    import { toast } from 'tategu/scripts/toast.ts';

    const showHours = async (day: HTMLInputElement) => {
        const url = new URL(location.href);
        url.searchParams.set('day', day.value);
        if (await refreshParts('hours', { url })) return;
        toast({ text: 'The hours of that day did not arrive', tone: 'danger', action: { label: 'Try again', run: () => showHours(day) } });
    };
    document.addEventListener('change', ({ target }) => {
        if (target instanceof HTMLInputElement && target.name === 'day' && target.value) void showHours(target);
    });
</script>
```

The hours that are seen are of another day until they arrive: the server checks the hour again when the form is sent. The same after something is saved: `await refreshParts(['repairs', 'late-count'])` draws those two again. It changes what is inside each one and its own `data-*`, also the ones that your script wrote there, and `aria-busy`, and no other attribute: the `id` goes in something around what changes. Each one sends `tg-refresh` when it is drawn, as Filters does: a script that listens looks at `event.target.id`. And for a Panel with a lot inside: the page draws `<div id="repair-detail">` for `?repair=2041`, and when a row is pressed, `openDialog(panel, row)` and `refreshParts('repair-detail', { url: '?repair=2041' })`.

## With Astro's router

`<ClientRouter />` goes from one page to another without loading it whole, and that changes four things.

- **A form that your script sends needs `data-astro-reload`**, and so does a link that it takes. The router hears `submit` and `click` first, and would go there too: with a GET, what was written ends in the address. Filters already has it.
- **A strict CSP is the one of the first page**, and it does not know what the next ones have inline. Nothing may be inline: the configuration is below.
- **A `server:defer` part does not arrive after changing page** with a strict CSP, because its script is inline: Loading says it, and "Try again" loads the page. Ask for that part with `refreshParts`, or give `data-astro-reload` to the links of that page.
- **A script runs once, and not in each page.** Listen on `document`, as in these recipes, or on `astro:page-load`. A message of Toast goes on in the next page, with its action.

```js
export default defineConfig({
    security: { csp: true },
    build: { inlineStylesheets: 'never' },
    vite: { build: { assetsInlineLimit: 0 } },
    // Only if there is Markdown: Shiki writes a style in each word.
    markdown: { syntaxHighlight: 'prism' },
});
```

```astro
---
import Button from 'tategu/Button.astro';
import Field from 'tategu/Field.astro';
---

<form method="post" data-weight data-astro-reload>
    <Field name="weight" type="number" label="Weight" suffix="kg" required />
    <Button type="submit" variant="primary" busyLabel="Saving">Save</Button>
</form>
```

## A conversation

As high as the window: only the messages move, and the box is always at the foot. It works without a script of yours, because the form goes to the server. To send without loading the page, see below.

```astro
---
import ArrowUp from '@lucide/astro/icons/arrow-up';
import Field from 'tategu/Field.astro';
import IconButton from 'tategu/IconButton.astro';
import Message from 'tategu/Message.astro';
import Messages from 'tategu/Messages.astro';
import PageHeader from 'tategu/PageHeader.astro';
import App from '../layouts/App.astro';

const { person, messages } = Astro.props;
---

<App title={person}>
    <div class="tg-fill">
        <PageHeader title={person} back={{ href: '/messages', label: 'Messages' }} />
        <Messages label={`Conversation with ${person}`} endLabel="Go to the last one">
            {messages.map((one) => <Message name={one.name} time={one.time} own={one.isMine}><p class="whitespace-pre-line">{one.text}</p></Message>)}
        </Messages>
        <form class="pt-3" method="post" data-tg-write data-astro-reload>
            <Field name="message" label={`Message to ${person}`} labelHidden multiline rows={1} placeholder="Write a message">
                <IconButton slot="end" type="submit" variant="primary" label="Send"><ArrowUp aria-hidden="true" /></IconButton>
            </Field>
        </form>
    </div>
</App>
```

With several conversations, put them in a SplitView: a list beside them, and on a phone one of the two.

To send without loading the page, draw an empty one beside it, `<template data-one><Message name="You" own sending><p class="whitespace-pre-line"></p></Message></template>`. It is seen at once, and what fails goes back to the box:

```ts
import { toast } from 'tategu/scripts/toast.ts';
import { tell } from '../lib/tell';

document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-tg-write]')) return;
    event.preventDefault();
    const box = form.querySelector('textarea');
    const text = box?.value.trim();
    const one = document
        .querySelector<HTMLTemplateElement>('[data-one]')
        ?.content.querySelector('li')
        ?.cloneNode(true);
    const words = one instanceof HTMLElement && one.querySelector('p.whitespace-pre-line');
    if (!box || !text || !words) return;
    words.textContent = text;
    document.querySelector('[data-tg-messages] ol')?.append(one);
    form.reset();
    const error = await tell('POST', location.href, { text });
    delete one.dataset.sending;
    if (!error) return;
    one.remove();
    // Not over what was written meanwhile.
    box.value = box.value ? `${text}\n${box.value}` : text;
    toast({ text: error, tone: 'danger' });
});
```

## An assistant

A conversation where the other one is a program: its answer arrives little by little, it may ask for permission, and it can be stopped. The page is the one of [a conversation](#a-conversation), and the server is who writes: it goes on if the person closes the page, and the page asks again for all that there is.

```astro
---
// src/components/Answer.astro
import Button from 'tategu/Button.astro';
import CopyButton from 'tategu/CopyButton.astro';
import Message from 'tategu/Message.astro';
import Notice from 'tategu/Notice.astro';
import Prose from 'tategu/Prose.astro';

const { id, time, state, step, text, html, question } = Astro.props;
---

<Message id={id} name="Fennel" nameHidden time={time} aria-busy={state === 'writing' ? 'true' : undefined} data-live={state === 'writing' || undefined}>
    {/* What it is doing now, such as "Looking at the soil". What it did goes in a Disclosure. */}
    {step && <p class="text-muted">{step}</p>}
    {state === 'writing' ? <p class="whitespace-pre-line" data-words>{text}</p> : <Prose size="small" set:html={html} />}
    {question && (
        <Notice title={question}>
            <Button slot="actions" size="small" variant="primary" data-reply="yes">Allow</Button>
            <Button slot="actions" size="small" data-reply="no">Not now</Button>
        </Notice>
    )}
    {state === 'failed' && <Notice tone="danger">The answer stopped before its end.<Button slot="actions" size="small" data-reply="again">Try again</Button></Notice>}
    {state === 'done' && <CopyButton slot="actions" iconOnly variant="ghost" size="small" value={text} label="Copy the answer" doneLabel="Copied" failText="It was not copied" />}
</Message>
```

```ts
import { askPage, refreshParts } from 'tategu/scripts/refresh.ts';
import { toast } from 'tategu/scripts/toast.ts';
import { tell } from '../lib/tell';

const following = new Set<string>();

/** `/api/answers/<id>` gives the text from its start, and goes on until the answer ends, asks or stops. */
async function follow(id: string): Promise<void> {
    if (following.has(id)) return;
    following.add(id);
    let isOver = false;
    for (let tries = 1; !isOver && tries < 7 && document.getElementById(id); tries++) {
        try {
            const answer = await fetch(`/api/answers/${id}`);
            const reader = answer.body?.pipeThrough(new TextDecoderStream()).getReader();
            if (!answer.ok || !reader) throw new Error('no answer');
            let text = '';
            for (let one = await reader.read(); !one.done; one = await reader.read()) {
                tries = 1;
                text += one.value;
                const words = document.querySelector(`#${CSS.escape(id)} [data-words]`);
                if (words) words.textContent = text;
            }
            isOver = true;
        } catch {
            await new Promise((done) => setTimeout(done, 500 * tries));
        }
    }
    following.delete(id);
    if (!document.getElementById(id)) return;
    // Now with its titles, its lists and its buttons. If it is not the end, it is followed again.
    if (isOver && (await refreshParts(id))) return void setTimeout(followAll, 500);
    const run = () => void follow(id);
    toast({ text: 'The rest did not arrive', tone: 'danger', action: { label: 'Try again', run } });
}
const followAll = () => {
    for (const one of document.querySelectorAll('[data-live]')) void follow(one.id);
};
/** Call it when the message of "A conversation" was saved: `own` is the one that was drawn at once. */
export async function drawAnswer(own: Element): Promise<void> {
    const page = await askPage(location.href);
    const list = own.parentElement;
    const all = page?.querySelectorAll('[data-tg-messages] ol > li[id]') ?? [];
    const added = [...all].filter((one) => !document.getElementById(one.id));
    if (!list || added.length === 0) return;
    own.remove();
    list.append(...added.map((one) => document.importNode(one, true)));
    followAll();
}
followAll();
// With Astro's router, instead of the line before: document.addEventListener('astro:page-load', followAll);

document.addEventListener('click', async ({ target }) => {
    const button = target instanceof Element && target.closest<HTMLElement>('[data-reply]');
    const id = button ? button.closest('li')?.id : undefined;
    if (!button || !id) return;
    const error = await tell('POST', `/api/answers/${id}`, { reply: button.dataset.reply });
    if (error) return void toast({ text: error, tone: 'danger' });
    await refreshParts(id);
    followAll();
});
```

- **Sending.** In the script of "A conversation", `if (!error) return void drawAnswer(one);`. Every Message has its `id`, also the ones of the person. While an answer is being written, the server puts the next message in line, or says no with words and it goes back to the box. The first message of a new conversation goes with the form, without a script: the server saves it and goes to its page.
- **While it writes** its `##` and `**` are seen, and at the end they are titles and strong words. When `step` changes, or it asks for permission, the server ends the request: the page draws the answer again, and goes on with it.
- **The text of a program is not safe**, and `set:html` writes what it is given. In what turns the Markdown into HTML, write its own HTML as text, and only the links that start with `https:` or with one `/` as links: `[here](javascript:…)` is one too.
- **Stopping.** An IconButton "Stop" beside the one that sends, `hidden` while nothing is `[data-live]`, that tells the server `stop`. What was written stays.
- **What was not sent yet** is kept with `localStorage.setItem('draft:' + id, box.value)` at each `input`, put back when the page is opened (`astro:page-load` with the router), and removed when the server has it.
- **Ideas to start** in a new conversation: a List of Row with `href="/new?ask=…"`, and that text in the `value` of the Field.
- **The older ones** are asked for with a Button in the first `<li>`: ask with `askPage` for the address that has them, and `prepend` its `<li>` without the ones that are here. When there are no more, take the button out and put the focus in the first one that arrived. What is being read stays where it is.

## Documentation, or a long article

Three columns with room, and one on a phone: there SectionNav and Contents are each one line that opens. An article of a blog is the same without SectionNav. The colours of the code are in the theme, so Markdown needs `markdown: { syntaxHighlight: 'prism' }` in the configuration of Astro.

```astro
---
import { getCollection, render } from 'astro:content';
import Button from 'tategu/Button.astro';
import Contents from 'tategu/Contents.astro';
import PageHeader from 'tategu/PageHeader.astro';
import Prose from 'tategu/Prose.astro';
import SectionNav from 'tategu/SectionNav.astro';
import Site from '../layouts/Site.astro';

export async function getStaticPaths() {
    const guides = await getCollection('guides');
    return guides.map((guide, index) => ({ params: { guide: guide.id }, props: { guide, next: guides[index + 1] } }));
}

const { guide, next } = Astro.props;
const { Content, headings } = await render(guide);
const titles = headings.filter(({ depth }) => depth === 2 || depth === 3).map(({ text, slug, depth }) => ({ label: text, href: `#${slug}`, level: depth }));
const pages = [
    { label: 'Start here', href: '/guides/start' },
    { label: 'Repairs', items: [{ label: 'Send one', href: '/guides/send' }, { label: 'Change one', href: '/guides/change' }] },
];
---

<Site title={guide.data.title}>
    <div class="grid grid-cols-1 gap-x-12 gap-y-3 lg:grid-cols-[13rem_minmax(0,1fr)_12rem]">
        <SectionNav label="Guides" items={pages} />
        {titles.length > 3 && <Contents class="lg:order-last" label="On this page" items={titles} />}
        <article class="mt-4 min-w-0 lg:mt-0">
            <PageHeader title={guide.data.title} />
            <Prose class="mt-6"><Content /></Prose>
            {next && <Button class="mt-12" href={`/guides/${next.id}`}>{next.data.title}</Button>}
        </article>
    </div>
</Site>
```

## A static site

Without a server, some pieces do their part in the browser.

- **What was chosen in ThemeSwitch** has to be there before the page is drawn: a small file in the head does it. It is `is:inline` so that Astro does not leave it for later, and as a file a strict CSP takes it.
- **Searching**: a file with everything that CommandPalette or Combobox read. Its address ends in `.json`, so they look in it and do not ask a server. `keywords` finds it, and is not seen.
- **Filters** needs a server that reads the address. For a short list use Table with `sort`, or PageNav with a page for each kind.
- **A form** goes to another service, with its address in `action`. The errors of the browser work the same, and a strict CSP needs that address in its `form-action`.
- **With `base`**, every `href` that you give has it already: `import.meta.env.BASE_URL`.
- A column at the right in a table of Markdown arrives with a `style`. Prose puts it at the right anyway; with a strict CSP the console says that the `style` was blocked.

```astro
---
// src/layouts/Site.astro
import '../styles/global.css';
import Search from '@lucide/astro/icons/search';
import CommandPalette from 'tategu/CommandPalette.astro';
import IconButton from 'tategu/IconButton.astro';
import SiteFooter from 'tategu/SiteFooter.astro';
import SiteHeader from 'tategu/SiteHeader.astro';
import ThemeSwitch from 'tategu/ThemeSwitch.astro';
import mode from 'tategu/mode.js?url&no-inline';

const { title } = Astro.props;
const to = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
const items = [
    { label: 'Work', href: to('work') },
    { label: 'Guides', href: to('guides') },
];
---

<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <script is:inline src={mode}></script>
    </head>
    <body>
        <SiteHeader label="Main" skipLabel="Go to the content" menuLabel="Open the menu" items={items}>
            <a slot="brand" href={to('')}>Harbour workshop</a>
            <IconButton slot="actions" label="Search" commandfor="search" command="show-modal"><Search aria-hidden="true" /></IconButton>
        </SiteHeader>
        <main id="content" tabindex="-1"><slot /></main>
        <SiteFooter label="More pages" note="© 2026 Harbour workshop">
            <ThemeSwitch slot="end" label="Appearance" labelHidden systemLabel="System" lightLabel="Light" darkLabel="Dark" />
        </SiteFooter>
        <CommandPalette id="search" label="Search" placeholder="A guide or a piece" emptyText="Nothing has those words" groups={[{ label: 'Go to', items }]} src={to('search.json')} foundLabel="Found" failText="The search did not arrive" />
    </body>
</html>
```

```ts
// src/pages/search.json.ts
import { getCollection } from 'astro:content';

export async function GET() {
    const guides = await getCollection('guides');
    return Response.json(
        guides.map(({ id, data }) => ({
            label: data.title,
            hint: 'Guide',
            href: `${import.meta.env.BASE_URL.replace(/\/$/, '')}/guides/${id}`,
            keywords: data.topics.join(' '),
        })),
    );
}
```

## Telling the server

For what is saved without a form that loads the page. It answers with nothing when it is done, and with words when it is not: "Biscuit has £184 to pay first" helps, and "It could not be saved" does not. The server sends them as `{ "error": "…" }` with a status of 400 or more. Each address of `/api` looks at who asks: 401 without a session, and never the page to sign in, and 404 for what is not of that person. An id in an address is only what somebody wrote.

```ts
// src/lib/tell.ts
export async function tell(
    method: string,
    path: string,
    body?: unknown,
): Promise<string | undefined> {
    const text = body === undefined ? undefined : JSON.stringify(body);
    try {
        const answer = await fetch(path, {
            method,
            headers: { 'content-type': 'application/json' },
            body: text ?? null,
            // It arrives also when the person leaves the page. The browser refuses more than 64 KB.
            keepalive: (text?.length ?? 0) < 20_000,
        });
        // Sent to the page to sign in, that answers well too.
        if (answer.redirected) return 'It was not saved: your session has ended. Sign in again.';
        if (answer.ok) return undefined;
        // A page of error is not JSON.
        const { error } = await answer.json().catch(() => ({}));
        return error || 'It could not be saved. Try again.';
    } catch {
        return 'It could not be saved: there is no connection. Try again.';
    }
}
```

## Taking something out, with undo

It goes at once, and can come back. The server is told twice: when it goes and when it comes back. It is told before the row has gone, so leaving the page does not stop it.

```ts
import { removeRow } from 'tategu/scripts/list.ts';
import { toast } from 'tategu/scripts/toast.ts';
import { tell } from '../lib/tell';

async function takeOut(row: HTMLElement, id: string): Promise<void> {
    const [error, putBack] = await Promise.all([
        tell('DELETE', `/api/repairs/${id}`),
        removeRow(row),
    ]);
    if (error) {
        putBack();
        toast({ text: error, tone: 'danger' });
        return;
    }
    toast({
        text: 'Repair deleted',
        action: {
            label: 'Undo',
            run: async () => {
                const failed = await tell('POST', `/api/repairs/${id}/restore`);
                if (failed) toast({ text: failed, tone: 'danger' });
                else putBack();
            },
        },
    });
}
```

## Moving something by hand

A card of a Board, or a row of a List with `moveLabel`. It is in its new place before the server knows, and goes back if it could not be saved. The server gets the place that it has now, and not the order of all of them: two people may be moving things.

```ts
import type { MoveDetail } from 'tategu/scripts/order.ts';
import { toast } from 'tategu/scripts/toast.ts';
import { tell } from '../lib/tell';

document.addEventListener('tg-move', async (event) => {
    const { value, to, index, restore } = (event as CustomEvent<MoveDetail>).detail;
    const error = await tell('POST', `/api/repairs/${value}/place`, { state: to, index });
    if (!error) return;
    restore();
    toast({ text: error, tone: 'danger' });
});
```

## Several things at once

Over the list that is searched. The three share one id: Filters changes what is inside `repairs`, and SelectionBar follows its rows from outside of it, so both go on working when the rows change. What was chosen is not lost when a search takes it away.

```astro
---
import Button from 'tategu/Button.astro';
import Field from 'tategu/Field.astro';
import Filters from 'tategu/Filters.astro';
import Pick from 'tategu/Pick.astro';
import SelectionBar from 'tategu/SelectionBar.astro';
import Table from 'tategu/Table.astro';

const { repairs, q } = Astro.props;
---

<Filters results="repairs" summary={`${repairs.length} repairs`} submitLabel="Search" failText="The repairs did not arrive." retryLabel="Try again">
    <Field name="q" type="search" label="Search repairs" labelHidden placeholder="Search" value={q} />
</Filters>
<div class="mt-4" id="repairs">
    <Table label="Repairs" columns={[{ label: 'Choose', labelHidden: true }, { label: 'Piece' }, { label: 'State' }]}>
        {repairs.map((repair) => <tr><td><Pick name="repairs" value={repair.id} label={`Choose: ${repair.piece}`} /></td><td><a class="tg-press" href={`/repairs/${repair.id}`}>{repair.piece}</a></td><td>{repair.state}</td></tr>)}
    </Table>
</div>
<SelectionBar for="repairs" label="Chosen repairs" countText="{n} chosen" awayText="{n} not shown" allLabel="Choose all" clearLabel="Choose none">
    <Button variant="ghost" data-ready busyLabel="Saving">Mark as ready</Button>
</SelectionBar>

<script>
    import { setButtonState } from 'tategu/scripts/button.ts';
    import { refreshResults } from 'tategu/scripts/filters.ts';
    import { chosenOf, clearSelection } from 'tategu/scripts/selection.ts';
    import { toast } from 'tategu/scripts/toast.ts';
    import { tell } from '../lib/tell';

    document.addEventListener('click', async ({ target }) => {
        const button = target instanceof Element && target.closest<HTMLElement>('[data-ready]');
        const bar = button && button.closest<HTMLElement>('[data-tg-selection]');
        const filters = document.querySelector<HTMLFormElement>('form[role="search"]');
        if (!button || !bar || !filters) return;
        const ids = chosenOf(bar);
        setButtonState(button, 'busy');
        const error = await tell('PUT', '/api/repairs/ready', ids);
        setButtonState(button, 'idle');
        if (error) {
            toast({ text: error, tone: 'danger' });
            return;
        }
        clearSelection(bar);
        // The rows as they are now, in the same page of the list.
        await refreshResults(filters, { keepPage: true });
        toast({
            text: ids.length === 1 ? '1 repair is ready' : `${ids.length} repairs are ready`,
            // The bar has gone with its button, so the focus goes to the search.
            returnTo: filters.querySelector<HTMLElement>('input'),
            action: {
                label: 'Undo',
                run: async () => {
                    const failed = await tell('DELETE', '/api/repairs/ready', ids);
                    if (failed) toast({ text: failed, tone: 'danger' });
                    else await refreshResults(filters, { keepPage: true });
                },
            },
        });
    });
</script>
```

Without scripts of your own: put all of it but Filters in a `<form method="post">`, give the buttons `type="submit"`, a `name` and a `value`, and read `data.getAll('repairs')` in the server.

## Lines that the server checks

The lines of an invoice, of an order or of a recipe. Each one comes back with what was written and with its own error.

```astro
---
import Field from 'tategu/Field.astro';
import Repeater from 'tategu/Repeater.astro';
import SaveBar from 'tategu/SaveBar.astro';
import { readLines } from 'tategu/scripts/form.ts';
import { readNumber } from 'tategu/scripts/number.ts';
import App from '../layouts/App.astro';
import { saveLines } from '../lib/repairs';

export const prerender = false;

interface Line {
    text?: string;
    price?: string;
    error?: string;
}

const data = Astro.request.method === 'POST' ? await Astro.request.formData() : undefined;
let rows: Line[] = [{}];
if (data) {
    // Only what is asked for: a line can arrive with anything else that somebody adds to it.
    rows = readLines(data, 'lines').slice(0, 200).map(({ text, price }) => ({ text, price, error: readNumber(price ?? '') === null ? 'Write a price, such as 45' : undefined }));
    if (rows.every(({ error }) => !error) && (await saveLines(rows))) return Astro.redirect('/repairs?saved');
}
---

<App title="New invoice">
    <form method="post">
        <Repeater label="Work" rows={rows} addLabel="Add a line" removeLabel="Take out" min={1}>
            {(row: Line | undefined, key: string) => (
                <div class="grid gap-2 @lg:grid-cols-[minmax(0,1fr)_8rem]">
                    <Field label="What was done" labelHidden placeholder="What was done" name={`lines[${key}].text`} value={row?.text} />
                    <Field label="Price" labelHidden placeholder="Price" type="number" suffix="€" name={`lines[${key}].price`} value={row?.price} invalidMessage="Write a price, such as 45" error={row?.error} />
                </div>
            )}
        </Repeater>
        <SaveBar text="Not saved" saveLabel="Save invoice" busyLabel="Saving" discardLabel="Discard" changed={Boolean(data)} />
    </form>
</App>
```

## Figures that follow what is written

A total, a tax, what is left of a budget. The server draws the first figure, and one function draws the next ones from the whole form, never from the last change: so a line that is taken out and "Discard" are right without another case.

```astro
---
import Field from 'tategu/Field.astro';
import Table from 'tategu/Table.astro';
import App from '../layouts/App.astro';

const costs = [{ id: 'wood', name: 'Wood', price: 120 }, { id: 'varnish', name: 'Varnish', price: 35 }];
const total = costs.reduce((sum, { price }) => sum + price, 0);
---

<App title="Costs">
    <form method="post" data-costs>
        <Table label="Costs" columns={[{ label: 'What' }, { label: 'Price', align: 'end' }]}>
            {costs.map(({ id, name, price }) => (
                <tr>
                    <th scope="row">{name}</th>
                    <td><Field class="ms-auto w-28" label={`Price of ${name}`} labelHidden name={`price.${id}`} type="number" min={0} suffix="€" value={price} invalidMessage="Write a price, such as 45" /></td>
                </tr>
            ))}
            <tr slot="foot"><td>Total</td><td><output data-total>{total} €</output></td></tr>
        </Table>
    </form>
</App>

<script>
    import { readNumber } from 'tategu/scripts/number.ts';

    function add(form: HTMLFormElement): void {
        const prices = [...new FormData(form)].filter(([name]) => name.startsWith('price.')).map(([, value]) => readNumber(String(value)) ?? 0);
        const total = form.querySelector('[data-total]');
        const words = `${prices.reduce((sum, price) => sum + price, 0).toLocaleString(document.documentElement.lang)} €`;
        // Only when it is another one: an `<output>` is read aloud.
        if (total && total.textContent !== words) total.textContent = words;
    }

    // `change` too: a Repeater sends it when a line is added, taken out or put back.
    for (const type of ['input', 'change'])
        document.addEventListener(type, ({ target }) => {
            const form = target instanceof Element && target.closest<HTMLFormElement>('[data-costs]');
            if (form) add(form);
        });
    // The fields go back after the event, and not in it.
    document.addEventListener('reset', ({ target }) => setTimeout(() => add(target as HTMLFormElement)));
</script>
```

When a part of the form is only asked with some answers, it is Fields with `when`, and what it hides is not in the `FormData`: the total is right without looking at it.

## An account

The same page for who is wrong and who is not known: it never says if an email has an account. The email stays written, and the password does not. The code is one field, so the phone offers it and it can be pasted. Astro already refuses a form that comes from another site. Behind a proxy, or in a container, it needs to know its own address, or it refuses all of them with a 403: `security: { allowedDomains: [{ hostname: 'example.com' }] }` in `astro.config`.

```astro
---
import Button from 'tategu/Button.astro';
import Field from 'tategu/Field.astro';
import Fields from 'tategu/Fields.astro';
import Link from 'tategu/Link.astro';
import Notice from 'tategu/Notice.astro';
import Page from '../layouts/Page.astro';
import { signIn } from '../lib/account';

export const prerender = false;

const data = Astro.request.method === 'POST' ? await Astro.request.formData() : undefined;
const email = String(data?.get('email') ?? '');
const answer = data && (await signIn(email, String(data.get('password') ?? '')));
if (answer === 'code') return Astro.redirect('/sign-in/code');
const words = {
    wrong: 'The email or the password is not right.',
    often: 'Too many times. Wait ten minutes, or ask for a new password.',
};
const problem = answer ? words[answer as keyof typeof words] : undefined;
---

<Page title="Sign in">
    <main class="mx-auto max-w-sm px-4 pt-[clamp(2rem,18vh,10rem)] pb-10">
        <h1 class="font-title text-2xl font-semibold tracking-tight">Sign in</h1>
        {problem && <Notice class="mt-6" tone="danger">{problem}</Notice>}
        <form class="mt-6" method="post">
            <Fields>
                <Field label="Email" name="email" type="email" autocomplete="username" required value={email} invalidMessage="Write an email like name@example.com" />
                <Field label="Password" name="password" type="password" autocomplete="current-password" required showLabel="Show the password" hideLabel="Hide the password" invalidMessage="Write your password" autofocus={Boolean(problem)} />
            </Fields>
            <Button class="mt-6 w-full" type="submit" variant="primary" busyLabel="Signing in">Sign in</Button>
        </form>
        <p class="mt-5"><Link variant="quiet" href="/forgotten">I do not remember my password</Link></p>
    </main>
</Page>
```

- **A new account:** the same, with `autocomplete="new-password"` and what it needs in its `hint`. One field for the password is enough, because it can be seen. It does not say that an email is already known: the answer is always "We have written to that email", and who has an account gets another letter.
- **The code:** `<CodeField name="code" label="Code" hint="We sent it to your email" invalidMessage="Write the six figures" error={…} />`, its Button, and a Link to send it again. In the server it ends after ten minutes and after five attempts.
- **The forgotten password:** only the email, and always the same answer: "If there is an account with that email, we have just written to it."
- **When it goes well:** `await Astro.session?.regenerate()` before you write who it is, so that a session from before is worth nothing.

## Several pages and a last check

For what is long and is done once: a request, a purchase, a first setup. Each page is one question or a few that go together, with its address, so Back works and nothing is lost. What was answered is kept in the session. The last page shows everything before it is sent, and each answer can be changed without going through the rest again.

```astro
---
// src/pages/request/[step].astro
import Button from 'tategu/Button.astro';
import Fact from 'tategu/Fact.astro';
import Facts from 'tategu/Facts.astro';
import Field from 'tategu/Field.astro';
import Link from 'tategu/Link.astro';
import Steps from 'tategu/Steps.astro';
import Page from '../layouts/Page.astro';
import { sendRequest } from '../lib/requests';

export const prerender = false;

const pages = [
    { step: 'piece', label: 'The piece', field: 'What is it?', missing: 'Write what it is' },
    { step: 'problem', label: 'What happens', field: 'What happens to it?', missing: 'Write what happens to it' },
    { step: 'check', label: 'Check' },
] as const;
const at = pages.findIndex(({ step }) => step === Astro.params.step);
const page = pages[at];
if (!page) return new Response(null, { status: 404 });

const answers: Record<string, string> = (await Astro.session?.get('request')) ?? {};
const isChange = Astro.url.searchParams.has('change');
// Nobody arrives at the last one with something missing.
const missing = pages.slice(0, at).find((one) => 'field' in one && !answers[one.step]);
if (missing) return Astro.redirect(`/request/${missing.step}`);

let error: string | undefined;
if (Astro.request.method === 'POST') {
    if (!('field' in page)) {
        await sendRequest(answers);
        Astro.session?.delete('request');
        return Astro.redirect('/request/thanks');
    }
    const answer = String((await Astro.request.formData()).get('answer') ?? '').trim();
    if (!answer) error = page.missing;
    else {
        Astro.session?.set('request', { ...answers, [page.step]: answer });
        return Astro.redirect(`/request/${isChange ? 'check' : pages[at + 1]?.step}`);
    }
}
---

<Page title={page.label}>
    <main class="mx-auto max-w-lg px-4 py-10">
        <Steps label="Your request" current={at + 1} doneLabel="Done" items={pages.map(({ step, label }) => ({ label, href: `/request/${step}` }))} />
        <form class="mt-10" method="post">
            {'field' in page ? (
                <Field name="answer" label={page.field} multiline required value={answers[page.step]} error={error} invalidMessage={page.missing} />
                <Button class="mt-6" type="submit" variant="primary">{isChange ? 'Save the change' : 'Go on'}</Button>
            ) : (
                <h1 class="mb-6 font-title text-2xl font-semibold tracking-tight">Check it before you send it</h1>
                <Facts>
                    {pages.map((one) => 'field' in one && (
                        <Fact label={one.label}>{answers[one.step]}{' '}<Link href={`/request/${one.step}?change`} aria-label={`Change: ${one.label}`}>Change</Link></Fact>
                    ))}
                </Facts>
                <Button class="mt-8" type="submit" variant="primary" busyLabel="Sending">Send the request</Button>
            )}
        </form>
    </main>
</Page>
```

## Who may do what

A table where each box says yes or no: its row and its column are its name. The first column is wide enough for a phone, and the rest goes sideways.

```astro
---
import Checkbox from 'tategu/Checkbox.astro';
import SaveBar from 'tategu/SaveBar.astro';
import Table from 'tategu/Table.astro';

const { rights, roles } = Astro.props;
---

<form method="post">
    <Table label="Who may do what" columns={[{ label: 'What' }, ...roles.map(({ name }) => ({ label: name }))]}>
        {rights.map((right) => (
            <tr>
                <td class="min-w-44">{right.label}</td>
                {roles.map((role) => (
                    <td><Checkbox label={`${role.name}: ${right.label}`} labelHidden name={right.id} value={role.id} checked={role.rights.includes(right.id)} disabled={role.isOwner} /></td>
                ))}
            </tr>
        ))}
    </Table>
    <SaveBar text="Not saved" saveLabel="Save" busyLabel="Saving" discardLabel="Discard" />
</form>
```

What is not marked is not sent, and neither is what is disabled: the server starts from none, and gives the owner all of them. It checks each request too: to hide a button is not to forbid it.

## Asking for cookies

Only when there are some that the site does not need, such as statistics: the ones of the library keep what the person chose, and do not need it. Before a yes nothing is sent. Saying no is as easy as saying yes: two buttons that look the same, together. It does not cover the page nor stop it, and the choice can be changed from the foot of every page. `/api/statistics` keeps the answer in a cookie for some months, a no too, and goes back to the page: only to the path of the `referer`, and only when its origin is this one.

```astro
---
// In the layout of the site, before the foot
import Button from 'tategu/Button.astro';
import Card from 'tategu/Card.astro';
import Link from 'tategu/Link.astro';

const choice = Astro.cookies.get('statistics')?.value;
---

{choice === undefined && (
    <Card class="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-lg shadow-float print:hidden" title="Can we count your visit?">
        <p>With statistics we know which pages are useful. Without them the site works the same. <Link href="/cookies">What is kept, and for how long</Link></p>
        <form class="mt-4 grid grid-cols-2 gap-2" method="post" action="/api/statistics">
            <Button type="submit" name="choice" value="no">No</Button>
            <Button type="submit" name="choice" value="yes">Yes</Button>
        </form>
    </Card>
)}
{choice === 'yes' && <script src="../scripts/statistics.ts"></script>}
```

When the pages are made before, as in a static site, they do not know what this person chose. Draw the question always, `<Card id="ask" hidden …>` with the same inside, and a normal script shows it when there is no answer, and brings the statistics when it was yes. For that, the cookie is not `HttpOnly`:

```astro
<script>
    const ask = () => {
        const choice = document.cookie.match(/(?:^|; )statistics=(\w+)/)?.[1];
        document.querySelector('#ask')?.toggleAttribute('hidden', Boolean(choice));
        if (choice === 'yes') void import('../scripts/statistics.ts');
    };
    ask();
    // Back to a page that the browser had kept, and with `<ClientRouter />` in each page.
    window.addEventListener('pageshow', ask);
    document.addEventListener('astro:page-load', ask);
</script>
```

With `<ClientRouter />` a script runs once: `statistics.ts` counts each page in `astro:page-load`, and looks at the cookie each time, because it may be a no now.

## A shop

The pages of the products are made before (`prerender`), and are the same for everybody. The basket is of one person: it is drawn by one page of the server, `/basket`, and the panel of every page brings its part from there. So there is one basket and not two, and it works without scripts.

- **What is chosen** (colour, size) is in the address, `/lamps/odile?colour=moss`, so it can be sent to somebody. With few of them, a page for each colour.
- **The pictures**: `<Gallery variant="lead">`. **The list**: Tiles, with Filters.
- **At hand on a phone**: ActionBar with the price and "Add to basket", `class="md:hidden"`.
- **How much is in it** goes in a cookie that a script reads, because the page was made before. It is only a number: what is in the basket is in the session, and the server adds the prices again.
- **Without scripts** it works too: `/api/basket` keeps what arrives, writes the cookie of the number, and answers with a 303 to `/basket`.
- **Paying**: "Several pages and a last check". The card is in the page of who charges it.

```astro
---
// src/components/BasketPanel.astro, in the layout
import ShoppingBag from '@lucide/astro/icons/shopping-bag';
import IconButton from 'tategu/IconButton.astro';
import Panel from 'tategu/Panel.astro';

// The page of the basket has that part already, and two with one id would be mistaken.
const isBasket = Astro.url.pathname.replace(/\/$/, '') === '/basket';
---

<IconButton id="basket-link" label="Basket" href="/basket" count={0} data-astro-reload><ShoppingBag aria-hidden="true" /></IconButton>
{!isBasket && <Panel id="basket" title="Your basket" closeLabel="Close"><div id="basket-body"></div></Panel>}

<script>
    import { setButtonState } from 'tategu/scripts/button.ts';
    import { openDialog } from 'tategu/scripts/dialog.ts';
    import { refreshParts } from 'tategu/scripts/refresh.ts';
    import { toast } from 'tategu/scripts/toast.ts';

    const count = () => {
        const link = document.querySelector<HTMLElement>('#basket-link');
        const many = Number(document.cookie.match(/(?:^|; )basket-count=(\d+)/)?.[1] ?? 0);
        if (!link) return;
        link.dataset.count = many ? String(many) : '';
        link.ariaLabel = many ? `Basket, ${many}` : 'Basket';
    };
    count();
    // Back from another page, as it was left, and with `<ClientRouter />` in each page.
    window.addEventListener('pageshow', count);
    document.addEventListener('astro:page-load', count);

    const showBasket = async (opener: HTMLElement) => {
        const panel = document.querySelector<HTMLDialogElement>('#basket');
        // In the page of the basket there is none.
        if (!panel) return location.assign('/basket');
        openDialog(panel, opener);
        if (!(await refreshParts('basket-body', { url: '/basket' }))) location.assign('/basket');
        count();
    };
    document.addEventListener('click', (event) => {
        const link = event.target instanceof Element && event.target.closest<HTMLElement>('#basket-link');
        if (!link || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        void showBasket(link);
    });

    // `<form method="post" action="/api/basket" data-add data-astro-reload>`: without this it goes to /basket.
    document.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement) || !form.matches('[data-add]')) return;
        event.preventDefault();
        const button = event.submitter ?? form;
        if (event.submitter) setButtonState(button, 'busy');
        const answer = await fetch(form.action, { method: 'POST', body: new FormData(form, event.submitter) }).catch(() => null);
        if (event.submitter) setButtonState(button, 'idle');
        if (answer?.ok) await showBasket(button as HTMLElement);
        else toast({ text: 'It was not added. Try again.', tone: 'danger' });
    });
</script>
```

In `/basket` the part that is brought is `<div id="basket-body">`: a List with a Row for each line (`removeRow` and undo, as in "Taking something out"), and `<Facts variant="sum">`. A code goes with its button inside: `<Field label="Discount code" name="code"><Button slot="end" type="submit" size="small" variant="ghost">Apply</Button></Field>`. When a line changes, `refreshParts('basket-body', { url: '/basket' })` draws the sums again.

## An overview

One figure leads, with its chart. The others are smaller and beside it, without a card around each one.

```astro
---
import Stat from 'tategu/Stat.astro';
import LineChart from 'tategu/LineChart.astro';

const euros = (value: number) => `${value.toLocaleString('en')} €`;
---

<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]">
    <section class="min-w-0">
        <Stat size="large" label="Income" value="4,120" suffix="€" change="820 € more than last month" trend="up" tone="ok" />
        <LineChart class="mt-5" label="Income each month" points={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} series={[{ label: 'Income', values: [2900, 3400, 1500, 3250, 3700, 3300, 4120] }]} format={euros} emptyText="Nothing was paid yet" />
    </section>
    <div class="grid content-start gap-6 border-line sm:max-lg:grid-cols-3 lg:border-s lg:ps-8">
        <Stat label="Waiting to be paid" value="640" suffix="€" change="2 invoices" href="/invoices" />
        <Stat label="Repairs finished" value="28" change="5 more than in November" trend="up" tone="ok" />
        <Stat label="Late" value="1" change="Walnut dining chair" href="/repairs?state=late" tone="danger" />
    </div>
</div>
```

## A page that is watched

Figures that change alone, lines that keep arriving, a job that takes minutes. It asks again only while the page is seen, and at once when the person comes back. When there is no answer it says so in the page, and not with a toast each time.

```astro
---
import Log from 'tategu/Log.astro';
import LogLine from 'tategu/LogLine.astro';
import Meter from 'tategu/Meter.astro';
import Stat from 'tategu/Stat.astro';
import { job, linesAfter, today } from '../lib/shop';

export const prerender = false;
---

<p class="min-h-5 text-muted" role="status" id="connection"></p>
<div id="figures"><Stat label="Orders today" value={today.orders} /></div>
<div id="job" data-state={job.state}><Meter label="Reading the file" progress value={job.read} max={job.all} text={`${job.read} / ${job.all} lines`} /></div>
<Log id="lines" label="Lines of the shop" endLabel="Go to the last line" newLabel="New lines: {n}" emptyText="Nothing has been said yet" max={2000} class="h-96">
    {linesAfter(0).map((one) => <LogLine data-id={one.id} time={one.time} level={one.level} source={one.service}>{one.text}</LogLine>)}
</Log>

<script>
    import { refreshParts } from 'tategu/scripts/refresh.ts';
    import { watch } from 'tategu/scripts/watch.ts';

    const say = (isUpToDate: boolean) => {
        const connection = document.querySelector('#connection');
        const words = isUpToDate ? '' : 'The page is not up to date: there is no answer. Trying again.';
        if (connection && connection.textContent !== words) connection.textContent = words;
    };
    const moreLines = async () => {
        const list = document.querySelector('#lines ol');
        const last = list?.lastElementChild?.getAttribute('data-id') ?? '0';
        const answer = await fetch(`/lines-after?id=${last}`, { signal: AbortSignal.timeout(8000) });
        // Sent to the page to sign in, that answers well too.
        if (!answer.ok || answer.redirected) return false;
        const page = new DOMParser().parseFromString(await answer.text(), 'text/html');
        list?.append(...page.querySelectorAll('li'));
        return true;
    };
    const start = () => {
        if (!document.querySelector('#figures')) return;
        watch('figures', 15, () => refreshParts('figures'), say);
        watch('job', 2, async () => {
            const hasArrived = await refreshParts('job');
            return document.querySelector<HTMLElement>('#job')?.dataset.state === 'done' ? 'done' : hasArrived;
        }, say);
        watch('lines', 2, moreLines, say);
    };
    start();
    // With `<ClientRouter />` a script runs once, and the person comes back to the page.
    document.addEventListener('astro:page-load', start);
</script>
```

```astro
---
// src/pages/lines-after.astro: only the lines, drawn as in the page.
import LogLine from 'tategu/LogLine.astro';
import { linesAfter } from '../lib/shop';

export const partial = true;
export const prerender = false;

const lines = linesAfter(Number(Astro.url.searchParams.get('id')) || 0);
---

{lines.map((one) => <LogLine data-id={one.id} time={one.time} level={one.level} source={one.service}>{one.text}</LogLine>)}
```

Only what is read is drawn again: a menu that is open, or a text that is being written, is closed when its part arrives.

## Something that saves itself

An editor without a button to save. One request at a time, always with the last thing that was written; without a connection it is kept in the device, and it is sent when there is one. The page says all the time how it is, and asks before it is closed only when something would be lost.

```ts
// src/scripts/saves-itself.ts
import { setSaveState } from 'tategu/scripts/saving.ts';

/** The answer of the server: `no` when it refused it, and it has to be seen. */
type Answer = 'yes' | 'no' | 'nobody';

/** With `<ClientRouter />` the one of before may still be trying when the page comes back. */
const stops = new Map<string, () => void>();

export const textOf = (form: HTMLFormElement) =>
    new URLSearchParams(
        [...new FormData(form)].map(([name, value]) => [name, String(value)]),
    ).toString();

export function savesItself(form: HTMLFormElement, state: HTMLElement): void {
    const key = `draft:${location.pathname}`;
    let timer = 0;
    let isSending = false;
    let isPending = false;
    let isKept = true;
    let isOver = false;
    stops.get(key)?.();
    stops.set(key, () => {
        isOver = true;
        clearTimeout(timer);
    });

    const send = async (text: string): Promise<Answer> => {
        try {
            const answer = await fetch(form.action, {
                method: 'POST',
                body: new URLSearchParams(text),
                signal: AbortSignal.timeout(15_000),
                // It arrives also when the page is closed. The browser refuses more than 64 KB.
                keepalive: text.length < 20_000,
            });
            // One that is broken, or too busy, is asked again alone.
            if (answer.status >= 500) return 'nobody';
            return answer.ok && !answer.redirected ? 'yes' : 'no';
        } catch {
            return 'nobody';
        }
    };
    const keep = (text: string) => {
        try {
            localStorage.setItem(key, text);
            return true;
        } catch {
            return false;
        }
    };
    const save = async () => {
        clearTimeout(timer);
        if (isSending || !isPending || isOver) return;
        isSending = true;
        isPending = false;
        setSaveState(state, 'saving');
        const text = textOf(form);
        const answer = await send(text);
        isSending = false;
        // Only the draft of what was sent: there may be a newer one.
        if (answer === 'yes' && localStorage.getItem(key) === text) localStorage.removeItem(key);
        if (isOver) return;
        // Something was written meanwhile: that is what has to be saved.
        if (answer === 'yes' && isPending) return save();
        if (answer === 'yes') {
            isKept = true;
            return setSaveState(state, 'saved');
        }
        isPending = true;
        isKept = keep(textOf(form)) && answer === 'nobody';
        setSaveState(state, isKept ? 'waiting' : 'failed');
        // `online` does not arrive when the one that is not there is the server.
        if (answer === 'nobody') timer = window.setTimeout(save, 15_000);
    };

    form.addEventListener('input', () => {
        isPending = true;
        // Before it is sent: the page may be closed now.
        isKept = keep(textOf(form));
        clearTimeout(timer);
        timer = window.setTimeout(save, 800);
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        void save();
    });
    state.addEventListener('tg-retry', save);
    const page = new AbortController();
    window.addEventListener('online', save, page);
    // A phone may close the page without another word.
    document.addEventListener(
        'visibilitychange',
        () => {
            if (document.visibilityState === 'hidden') void save();
        },
        page,
    );
    window.addEventListener(
        'beforeunload',
        (event) => {
            if ((isPending || isSending) && !isKept) event.preventDefault();
        },
        page,
    );
    // With `<ClientRouter />` the form goes, and the document stays.
    document.addEventListener(
        'astro:before-swap',
        () => {
            void save();
            page.abort();
        },
        page,
    );
}
```

```astro
---
import Field from 'tategu/Field.astro';
import Fields from 'tategu/Fields.astro';
import SaveState from 'tategu/SaveState.astro';
import { noteOf } from '../lib/notes';

export const prerender = false;
const note = await noteOf(Astro.params.id);
---

<form method="post" action={`/api/notes/${note.id}`} id="note">
    <SaveState id="state" class="mb-4" savingText="Saving" savedText="Saved" waitingText="Saved in this device, until there is a connection" failedText="It was not saved" retryLabel="Try again" />
    <Fields>
        <Field label="Title" name="title" value={note.title} />
        <Field label="Text" name="text" multiline value={note.text} />
    </Fields>
</form>

<script>
    import { fillForm } from 'tategu/scripts/form.ts';
    import { savesItself, textOf } from '../scripts/saves-itself';

    const start = () => {
        const form = document.querySelector<HTMLFormElement>('#note:not([data-ready])');
        const state = document.querySelector<HTMLElement>('#state');
        if (!form || !state) return;
        form.dataset.ready = '';
        savesItself(form, state);
        // What was left here without a connection.
        const key = `draft:${location.pathname}`;
        const draft = localStorage.getItem(key);
        if (!draft) return;
        // It arrived while the page was closed.
        if (draft === textOf(form)) return localStorage.removeItem(key);
        fillForm(form, Object.fromEntries(new URLSearchParams(draft)));
        form.dispatchEvent(new Event('input'));
    };
    start();
    document.addEventListener('astro:page-load', start);
</script>
```

When two people write in the same thing, send the version that was read with it, and let the server refuse an older one with a 409. Then show both with a Diff, or with BeforeAfter for each fact, and let the person choose. The drafts stay in the device: take them out when somebody signs out.
