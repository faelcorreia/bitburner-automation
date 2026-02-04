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
        ["port", DEFAULT_PORT]
    ]);
    let target = cmd.target;
    let delay = cmd.delay;
    let phase = cmd.phase;
    let port = cmd.port;

    await ns.sleep(delay);
    await ns.weaken(target);

    let data = {
        target: target,
        phase: phase
    }
    let written = false;
    while (!written) {
        written = ns.tryWritePort(port, data);
        await ns.sleep(200);
    }
}