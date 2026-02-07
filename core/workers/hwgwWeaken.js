// File: hwgwWeaken.js

const DEFAULT_TARGET = "n00dles";
const DEFAULT_DELAY = 0;
const DEFAULT_PHASE = "weaken";
const DEFAULT_PORT = 1337;

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["target", DEFAULT_TARGET],
        ["delay", DEFAULT_DELAY],
        ["phase", DEFAULT_PHASE],
        ["port", DEFAULT_PORT],
        ["id", null]
    ]);

    await ns.sleep(cmd.delay);
    let start = Date.now();
    await ns.weaken(cmd.target);
    let end = Date.now();

    let data = {
        target: cmd.target,
        phase: cmd.phase,
        id: cmd.id,
        time: end - start
    }
    let written = false;
    while (!written) {
        written = ns.tryWritePort(cmd.port, data);
        await ns.sleep(200);
    }
}