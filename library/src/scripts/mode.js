// The mode that ThemeSwitch keeps, before the page is drawn. Only for pages without a server.
{
    const read = () => {
        const mode = /(?:^|; )tg-mode=(light|dark)/.exec(document.cookie)?.[1];
        if (mode) document.documentElement.dataset.mode = mode;
    };
    read();
    // The router of Astro brings the attributes of the next page.
    document.addEventListener('astro:after-swap', read);
}
