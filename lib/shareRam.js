// File: shareRam.js

/** @param {NS} ns */
export async function main(ns) {
    while (true) {
        await ns.share();
    }
}