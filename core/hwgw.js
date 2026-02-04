import { Network } from "core/network";
import { Utils } from "lib/utils";
import { Target, BATCH_INTERVAL } from "models/target";

const LOOP_INTERVAL = 1000;

const LOG_DISABLED_METHODS = [
    "exec",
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
        new Utils(ns).killOthers();
        this.network = new Network(ns, true);

        // Disable spamming methods on log
        for (let i in LOG_DISABLED_METHODS) {
            ns.disableLog(LOG_DISABLED_METHODS[i]);
        };
    }

    /**
     * Attacks target
     * @param {Target} target target to attack
     * @returns {boolean} if attack was issue
     */
    attemptAttackTarget(target) {
        this.network.resetReservedRAM();
        let allocation = this.network.allocate(target);
        let attackStarted = false;
        if (allocation) {
            for (let attack of allocation) {
                let script = attack.script;
                let server = attack.server;
                let threads = attack.threads;
                let phase = attack.phase;
                let args = ["--target", target.name, "--delay", target.params.phases[phase].delay, "--phase", phase, "--port", DEFAULT_PORT];
                target.params.lastPhaseSize += target.params.lastPhase === phase ? 1 : 0;

                // Exec
                this.network.deployScript(script, server, target, threads, ...args);
            }
            this.ns.print(target.name + " started " + target.params.mode + " mode");
            this.network.attackStarted(target);
            this.ns.print("Attack on " + target.name + " started");
            attackStarted = true;
        }
        this.network.resetReservedRAM();
        return attackStarted;
    }

    /**
    * Create loop to deploy continuously
    */
    async deploy() {
        // Clean all data from the default port
        this.ns.clearPort(DEFAULT_PORT);
        // Iterate over queue (all targets in this moment)
        let queueSize = this.network.getQueueSize();
        for (let i = 0; i < queueSize; i++) {
            let target = this.network.getTargetFromQueue();
            if (!this.attemptAttackTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                this.network.addTargetToQueue(target);
            }
        }
        while (true) {
            let data = this.ns.readPort(DEFAULT_PORT);
            if (data === "NULL PORT DATA") {
                await this.ns.sleep(LOOP_INTERVAL);
                continue;
            }
            let target = this.network.getTarget(data.target);
            target.params.lastPhaseCount += data.phase === target.params.lastPhase ? 1 : 0;
            // All last phases scheduled finished
            if (target.params.lastPhaseCount === target.params.lastPhaseSize) {
                // Wait a little bit
                await this.ns.sleep(BATCH_INTERVAL);
                this.network.attackStopped(target);
                this.ns.print("Attack on " + target.name + " stopped");
                // Deploy again
                if (!this.attemptAttackTarget(target)) {
                    this.ns.print("Not enough RAM for " + target.name);
                    this.network.addTargetToQueue(target);
                }

                // Try to schedule a queued target
                let queuedTarget = this.network.getTargetFromQueue();
                if (queuedTarget && !this.attemptAttackTarget(queuedTarget)) {
                    this.ns.print("Not enough RAM for " + queuedTarget.name);
                    this.network.addTargetToQueue(queuedTarget);
                }
            }
        }
    }
}