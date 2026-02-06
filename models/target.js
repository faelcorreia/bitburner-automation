// File: target.js

import { Server } from "models/server";

export class Target extends Server {
    /**
     * @param {Server} server 
     * */
    constructor(server) {
        super(server.ns, server.name, server.path);
        this.processed = false;
        this.params = null;
    }

    getEfficiency() {
        return (this.ns.hackAnalyze(this.name) * this.ns.getServerMaxMoney(this.name)) / this.ns.getWeakenTime(this.name);
    }
}