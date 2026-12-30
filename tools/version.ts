/** The version of the package is the last one of the changelog: the tag is made from it. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const { version } = JSON.parse(read('library/package.json'));
const last = /^## \[(\d+\.\d+\.\d+[^\]]*)\]/m.exec(read('CHANGELOG.md'))?.[1];
if (version !== last) {
    console.error(`library/package.json says ${version}, and CHANGELOG.md says ${last}`);
    process.exit(1);
}
