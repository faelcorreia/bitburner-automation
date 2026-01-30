// File: loopWeaken.js

/** @param {NS} ns */
export async function main(ns) {
    if (ns.args.length != 1) {
        ns.exit();
    }
    let target = ns.args[0];

    while (true) {
        await ns.weaken(target);
    }
}