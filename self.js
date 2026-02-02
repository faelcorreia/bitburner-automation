// File: self.js

import { Hacking } from "lib/hacking";

/** @param {NS} ns */
export async function main(ns) {
    let hacking = new Hacking(ns, ns.print);
    hacking.deployHacking("self");
}