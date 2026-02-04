// File: script.js

export class Script {
    /** @param {NS} ns */
    constructor(ns, path) {
        this.path = path;
        this.ram = ns.getScriptRam(path);
    }
}