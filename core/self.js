import { Network } from "core/network";

export class Self {
    /** @param {NS} ns **/
    constructor(ns) {
        this.ns = ns;
        this.network = new Network(ns, true, true);
        this.ratios = {};
    }

    /** Deploy self-hack scripts to all rooted servers */
    async deploy() {
        let targets = [];
        let queueSize = this.network.getQueueSize();
        let totalEfficiency = 0;
        for (let i = 0; i < queueSize; i++) {
            let target = this.network.dequeueTarget();
            totalEfficiency += target.getEfficiency();
            targets.push(target);
        }
        for (let target of targets) {
            this.network.resetReservedRAM();
            this.ratios[target.name] = target.getEfficiency() / totalEfficiency;
            let allocation = this.network.allocate(target, this.calculateParams.bind(this));
            if (allocation) {
                for (let attack of allocation) {
                    let server = attack.server;
                    let phase = attack.phase;
                    let script = target.params.phases[phase].script;
                    let threads = attack.threads;
                    let args = ["--target", target.name];
                    // Exec
                    this.network.deployScript(script, server, target, threads, ...args);
                }
                this.ns.print("Self-hack on " + target.name + " started");
            } else {
                this.ns.print("Not enough RAM for self-hack on " + target.name);
            }
            this.network.resetReservedRAM();
        }
    }

    /**
     * Calculate parameters for self-hack on target
     * @param {Target} target target to hack
     * @param {number[]} serversFreeRAM free RAM on the pool of servers
     * @returns {object} parameters for self-hack, null if not enough RAM
     */
    calculateParams(target, serversFreeRAM) {
        let maxNetworkThreads = 0;
        for (let freeRAM of this.network.freeNetworkRAM) {
            maxNetworkThreads += Math.floor(freeRAM / this.network.scripts.self.ram);
        }
        let maxPoolThreads = 0;
        for (let freeRAM of serversFreeRAM) {
            maxPoolThreads += Math.floor(freeRAM / this.network.scripts.self.ram);
        }
        let ratio = this.ratios[target.name];
        let threads = Math.floor((maxNetworkThreads / maxPoolThreads) * ratio * maxPoolThreads);
        let params = {
            phases: {
                self: {
                    delay: 0,
                    threads: threads,
                    script: this.network.scripts.self
                }
            }
        };
        return params;
    }
}