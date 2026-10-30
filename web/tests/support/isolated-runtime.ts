import { test as base, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

// A fresh public server keeps editor tests independent of other classroom runs.
export const test = base.extend({
    baseURL: async ({}, use) => {
        const listener = createServer();
        await new Promise<void>(resolve => listener.listen(0, '127.0.0.1', resolve));
        const port = (listener.address() as { port: number }).port;
        await new Promise<void>((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
        const binary = process.env.DB2_TEST_BINARY || '/private/tmp/ec-games-interface-target/debug/ec-games';
        const server = spawn(binary, ['--bind', `127.0.0.1:${port}`], { cwd: resolve('..'), env: process.env, stdio: 'pipe' });
        let output = '';
        let failure: Error | null = null;
        server.on('error', error => { failure = error; });
        server.stdout.on('data', chunk => { output += chunk; });
        server.stderr.on('data', chunk => { output += chunk; });
        const url = `http://127.0.0.1:${port}`;
        try {
            await expect.poll(async () => {
                if (failure) throw failure;
                if (server.exitCode !== null) throw new Error(`Isolated server exited: ${output}`);
                return fetch(`${url}/api/health`).then(response => response.status).catch(() => 0);
            }).toBe(200);
            await use(url);
        } finally {
            if (server.pid && server.exitCode === null) {
                const exited = new Promise<void>(resolve => server.once('exit', () => resolve()));
                server.kill('SIGTERM');
                await exited;
            }
        }
    },
});
export { expect };
