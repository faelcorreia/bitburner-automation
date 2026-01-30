// File: loopHack.js

/** @param {NS} ns */
export async function main(ns) {
    await ns.sleep(Math.random() * 10000);
    if (ns.args.length != 1) {
        ns.exit();
    }
    let target = ns.args[0];

    while (true) {
        await ns.hack(target);
    }
}