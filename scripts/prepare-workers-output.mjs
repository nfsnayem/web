import { cp, mkdir, rm, rename } from 'node:fs/promises';
import { join } from 'node:path';

const sourceRoot = join('.cloudflare', 'output', 'v1', 'workers', 'default');
const sourceAssets = join(sourceRoot, 'assets');
const sourceBundle = join(sourceRoot, 'bundle');
const distDirectory = 'dist';
const workerDirectory = join(distDirectory, '_worker.js');

await rm(distDirectory, { recursive: true, force: true });
await mkdir(workerDirectory, { recursive: true });

await cp(sourceAssets, distDirectory, { recursive: true });
await cp(sourceBundle, workerDirectory, { recursive: true });
await rename(join(workerDirectory, 'entry.mjs'), join(workerDirectory, 'index.js'));
