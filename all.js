// File: all.js

/** @param {NS} ns */
export async function main(ns) {
    ns.run("autocrack.js", 1, "--loop");
    ns.run("spender.js", 1, "--loop");
    ns.run("hwgw.js", 1);
}