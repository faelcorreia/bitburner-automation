// File: all.js

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["keep", false]
    ])
    let keep = cmd.keep;

    ns.run("autocrack.js", 1, "--loop");
    if (keep)
        ns.run("spender.js", 1, "--loop", "--keep");
    else
        ns.run("spender.js", 1, "--loop");
    ns.run("hwgw.js", 1);

    ns.run("investor.js", 1, "--start");
}