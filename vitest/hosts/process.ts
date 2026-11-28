// Child processes of the host runner (run.ts). Each command leads its own process group so a dev server's workers die
// with it; killAll ends every group still alive when the runner exits.
import assert from 'node:assert';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import type { ServerStep } from './types.ts';

const COMMAND_TIMEOUT = 15 * 60_000;
const READY_TIMEOUT = 5 * 60_000;
const PROBE_TIMEOUT = 30_000;
const PORT_ATTEMPTS = 3;

const groups = new Set<number>();

interface Spawned {
    pid: number;
    exited: Promise<number | null>;
}

export function killAll() {
    for (const pid of groups) {
        signalGroup(pid, 'SIGKILL');
    }
}

function signalGroup(pid: number, signal: NodeJS.Signals) {
    try {
        process.kill(-pid, signal);
    } catch (error) {
        // ESRCH: the group is gone; EPERM: macOS answers so for a group left with only zombies (all members are ours)
        if (!['ESRCH', 'EPERM'].includes((error as NodeJS.ErrnoException).code ?? '')) {
            throw error;
        }
    }
}

function start(command: string[], cwd: string, env: NodeJS.ProcessEnv, log: string, signal?: AbortSignal): Spawned {
    const fd = fs.openSync(log, 'a');
    // An abort kills only the leader (and surfaces as an 'error' event, resolved below as null); callers sweep the group after
    const child = spawn(command[0], command.slice(1), { cwd, env, detached: true, stdio: ['ignore', fd, fd], signal, killSignal: 'SIGKILL' });
    fs.closeSync(fd);
    assert.ok(child.pid != null, `cannot spawn ${command[0]}`);
    const { pid } = child;
    groups.add(pid);
    const exited = new Promise<number | null>((resolve) => {
        child.on('exit', (code) => resolve(code));
        child.on('error', () => resolve(null));
    });
    return { pid, exited };
}

async function stop({ pid, exited }: Spawned) {
    signalGroup(pid, 'SIGTERM');
    await Promise.race([exited, setTimeout(10_000)]);
    // Members that outlive the leader still share its group id
    signalGroup(pid, 'SIGKILL');
    groups.delete(pid);
}

// Runs a command to completion; throws on a timeout or a non-zero exit
export async function exec(command: string[], cwd: string, env: NodeJS.ProcessEnv, log: string) {
    const timeout = AbortSignal.timeout(COMMAND_TIMEOUT);
    const spawned = start(command, cwd, env, log, timeout);
    const code = await spawned.exited;
    // Leftover members of the group: a build's worker pool, or everything a timed-out leader left behind
    signalGroup(spawned.pid, 'SIGKILL');
    groups.delete(spawned.pid);
    assert.ok(!timeout.aborted, `${command.join(' ')} timed out after ${COMMAND_TIMEOUT / 60_000} min`);
    assert.equal(code, 0, `${command.join(' ')} exited with ${code}`);
}

async function freePort() {
    const server = net.createServer().listen(0);
    await once(server, 'listening');
    const { port } = server.address() as net.AddressInfo;
    server.close();
    await once(server, 'close');
    return port;
}

// Process group ids of the processes listening on the port. shortcut: lsof lists only this user's processes, so another
// user's server on the port goes unnoticed; run as root if that ever happens
async function listenerGroups(port: number) {
    try {
        const { stdout } = await promisify(execFile)('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-Fg']);
        return new Set(
            stdout
                .split('\n')
                .filter((field) => field.startsWith('g'))
                .map((field) => Number(field.slice(1)))
        );
    } catch (error) {
        // lsof exits with 1 and prints nothing when no process matches
        if ((error as { code?: unknown; stdout?: string }).code === 1 && (error as { stdout?: string }).stdout === '') {
            return new Set<number>();
        }
        throw error;
    }
}

// Starts a server on a free port and resolves once it answers the step's first page; throws, with the server stopped,
// if it exits or never gets ready
export async function serve(step: ServerStep, cwd: string, env: NodeJS.ProcessEnv, log: string) {
    for (let attempt = 0; attempt < PORT_ATTEMPTS; attempt++) {
        const served = await serveOn(await freePort(), step, cwd, env, log);
        if (served) {
            return served;
        }
    }
    throw new Error(`another process took the free port ${PORT_ATTEMPTS} times`);
}

// Resolves undefined when another process listens on the port too: it took the port between freePort releasing it and
// the server binding it, and its answers (a 404, a 403) would pass for the server's
async function serveOn(port: number, step: ServerStep, cwd: string, env: NodeJS.ProcessEnv, log: string) {
    const baseUrl = `http://localhost:${port}`;
    const server = start(
        step.command.map((part) => part.replaceAll('{port}', String(port))),
        cwd,
        { ...env, PORT: String(port) },
        log
    );
    let exit: number | null | undefined;
    void server.exited.then((code) => (exit = code));
    const deadline = Date.now() + READY_TIMEOUT;
    while (true) {
        const owners = await listenerGroups(port);
        if ([...owners].some((owner) => owner !== server.pid)) {
            fs.appendFileSync(log, `\n[test:hosts] another process also listens on port ${port}; restarting on another port\n`);
            await stop(server);
            return undefined;
        }
        // Readiness is any response on the first real page, once the server's own group listens there, except 503,
        // which is how a dev server says it is still compiling; a 500 is a real answer and goes on to the page checks.
        // Dev servers compile the page on this request
        let ready = false;
        if (owners.has(server.pid)) {
            try {
                const response = await fetch(`${baseUrl}${step.pages[0]?.path ?? '/'}`, { signal: AbortSignal.timeout(PROBE_TIMEOUT) });
                await response.body?.cancel();
                ready = response.status !== 503;
            } catch {
                // not answering yet
            }
        }
        if (ready && exit === undefined) {
            return { baseUrl, close: () => stop(server) };
        }
        if (exit !== undefined || Date.now() > deadline) {
            await stop(server);
            throw new Error(exit === undefined ? `not ready after ${READY_TIMEOUT / 1000}s` : `exited with ${exit} before serving`);
        }
        await setTimeout(500);
    }
}
