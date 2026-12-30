# CodeBlock

Code to read and to copy, with the name of its file.

Also known as: snippet, terminal command.

- **Use it:** For an example, a command or an answer of an API, in documentation or in a screen of settings. With `wrap`, for a long text to paste in another place.
- **Not for:** Inside a long text of Markdown: Prose already draws it, without a button to copy. For one, cut the text there, and put this between two Prose. For a number or a key to copy use CopyButton. To write code: it needs an editor of its own.

```astro
---
import CodeBlock from 'tategu/CodeBlock.astro';
---

<CodeBlock code="pnpm add tategu" copyLabel="Copy the command" doneLabel="Copied" failText="It was not copied" />

<CodeBlock title="astro.config.mjs" code={code} copyLabel="Copy" doneLabel="Copied" failText="It was not copied">
    <Prism lang="js" code={code} />
</CodeBlock>
```

## Props

It also takes the attributes of `<figure>`, and `class`.

| Prop | Type | |
|---|---|---|
| `code` (required) | `string` | The code itself: what is seen, and what is copied. |
| `title` | `string` | The name of its file, or what it is, such as "Terminal". |
| `copyLabel` (required) | `string` | What its button does, such as "Copy the code". |
| `doneLabel` (required) | `string` | What it says for a moment afterwards, such as "Copied". |
| `failText` (required) | `string` | What it says when the browser does not let it, such as "It was not copied". |
| `wrap` | `boolean` | Long lines go on below: for a text to paste in another place, such as a prompt or a key. Code is easier to read without it. |

## Slots

- `default`: The same code with its colours: `Prism` of `@astrojs/prism`. The library gives the colours, from the theme. Not `Code` of Astro: Shiki writes a `style` in each word, and a strict CSP blocks it. For Markdown, `markdown: { syntaxHighlight: 'prism' }` in the configuration of Astro.

## With a script

`Prism` in a page that is drawn when it is asked for: `pnpm add prismjs`, and `vite: { ssr: { external: ['prismjs'] } }`, or it does not find its languages.
