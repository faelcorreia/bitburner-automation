// File: script.js

export class Script {
    /** @param {NS} ns */
    constructor(ns, path) {
        this.ns = ns;
        this.path = path;
        this.ram = ns.getScriptRam(path);
    }
}