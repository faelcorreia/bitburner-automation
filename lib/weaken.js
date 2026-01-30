// File: weaken.js

/** @param {NS} ns */
export async function main(ns) {
    if (ns.args.length != 1) {
        ns.exit();
    }
    var target = ns.args[0];

    while (true) {
        await ns.weaken(target);
    }
}