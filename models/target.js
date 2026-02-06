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

    getStableCycleTime() {
        return this.ns.getWeakenTime(this.name);
    }

    getEfficiency() {
        return (this.ns.hackAnalyze(this.name) * this.ns.getServerMaxMoney(this.name)) / this.getStableCycleTime();
    }
}