import { access, cp, rm } from 'node:fs/promises';

const source = new URL('../apps/web/dist/', import.meta.url);
const destination = new URL('../dist/', import.meta.url);

// Amplify expects dist at the repository root; Node and Vercel use apps/web/dist.
// Check the build exists before replacing the previous staging directory.
await access(new URL('index.html', source));
await rm(destination, { recursive: true, force: true });
await cp(source, destination, { recursive: true });
console.log('Staged apps/web/dist in dist for deployment.');
