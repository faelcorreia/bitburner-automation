import { Network } from "core/network";
import { Utils } from "lib/utils";
import { Target, DEFAULT_INTERVAL } from "models/target";

const LOG_DISABLED_METHODS = [
    "scan",
    "sleep",
    "getServerMaxRam",
    "getServerUsedRam",
    "getServerMaxMoney",
    "getServerMoneyAvailable",
    "getServerSecurityLevel",
    "getServerMinSecurityLevel",
    "getServerRequiredHackingLevel",
    "getHackingLevel"
];

// Default port to sync batch finish
const DEFAULT_PORT = 1337;

export class HWGW {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
        this.network = new Network(ns, true);

        this.utils = new Utils(ns);

        // Disable spamming methods on log
        for (let i in LOG_DISABLED_METHODS) {
            ns.disableLog(LOG_DISABLED_METHODS[i]);
        };
        this.utils.killOthers();
    }

    /**
     * Attacks target
     * @param {Target} target 
     * @returns {boolean} if attack was issue
     */
    attackTarget(target) {
        let allocation = this.network.allocate(target);
        if (allocation) {
            target.params.lastPhaseCount = 0;
            for (let attack of allocation) {
                let script = attack.script;
                let server = attack.server;
                let threads = attack.threads;
                let phase = attack.phase;
                let args = ["--target", target.name, "--delay", target.params.phases[phase].delay, "--phase", phase, "--port", DEFAULT_PORT];
                target.params.lastCountSize += target.params.lastPhase === phase ? 1 : 0;

                // Exec
                this.network.deployScript(script, server, target, threads, ...args);
            }
            this.ns.print(target.name + " started " + target.params.mode + " mode");
            this.network.attackStarted(target);
            return true;
        }
        return false;
    }

    /**
    * Create loop to deploy continuously
    */
    async deploy() {
        // Clean all data from the default port
        this.ns.clearPort(DEFAULT_PORT);
        // Iterate over queue (all targets in this moment)
        let queueSize = this.network.targetsQueue.length;
        for (let i = 0; i < queueSize; i++) {
            let target = this.network.getTargetFromQueue();
            if (!this.attackTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                this.network.addTargetToQueue(target);
            }
        }
        while (true) {
            let finished = this.ns.readPort(DEFAULT_PORT);
            if (finished === "NULL PORT DATA") {
                await this.ns.sleep(DEFAULT_INTERVAL);
                continue;
            }
            finished = finished.split("|");
            let finishedTargetName = finished[0];
            let finishedPhase = finished[1];
            let finishedTarget = this.network.getTarget(finishedTargetName);
            finishedTarget.params.lastPhaseCount += finishedPhase === finishedTarget.params.lastPhase ? 1 : 0;
            // All last phases scheduled finished
            if (finishedTarget.params.lastPhaseCount === finishedTarget.params.lastPhaseSize) {
                // Wait a little bit
                await this.ns.sleep(DEFAULT_INTERVAL);
                this.network.attackStopped(finishedTarget);
                // Deploy again
                if (!this.attackTarget(finishedTarget)) {
                    this.ns.print("Not enough RAM for " + finishedTarget.name);
                    this.network.addTargetToQueue(finishedTarget);
                }
                // Try to schedule a queued target
                let queuedTarget = this.network.getTargetFromQueue();
                if (queuedTarget && !this.attackTarget(queuedTarget)) {
                    this.ns.print("Not enough RAM for " + queuedTarget.name);
                    this.network.addTargetToQueue(queuedTarget);
                }
            }
        }
    }
}