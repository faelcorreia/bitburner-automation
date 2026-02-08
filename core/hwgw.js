import { Network } from "core/network";
import { Target } from "models/target";

const LOOP_INTERVAL = 200;
// Default interval to use between phases
const BATCH_INTERVAL = 200;
// Modes based on actual security and money
const MODES = Object.freeze({
    SECURITY: "security",
    MONEY: "money",
    STABLE: "stable"
});
// Phases used in HWGW batch strategy
const PHASES = Object.freeze({
    WEAKEN_HACK: "weakenHack",
    WEAKEN_GROW: "weakenGrow",
    HACK: "hack",
    GROW: "grow"
});
// Start hack fraction to use
const START_HACK_FRACTION = 0.90;
// Decrease step of hack fraction to fit network
const HACK_FRACTION_STEP = 0.01;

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

const PHASES_ORDER = ["hack", "weakenHack", "grow", "weakenGrow"];

// Default port to sync batch finish
const DEFAULT_PORT = 1337;

export class HWGW {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
        this.network = new Network(ns, true, true);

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
        let allocation = this.network.allocate(target, this.calculateParams.bind(this));
        let attackStarted = false;
        if (allocation) {
            allocation.sort((a, b) => PHASES_ORDER.indexOf(a.phase) - PHASES_ORDER.indexOf(b.phase));
            let attackId = crypto.randomUUID();
            for (let attack of allocation) {
                let server = attack.server;
                let phase = attack.phase;
                let script = target.params.phases[phase].script;
                let threads = attack.threads;
                let args = ["--target", target.name, "--delay", target.params.phases[phase].delay, "--phase", phase, "--port", DEFAULT_PORT, "--id", attackId];
                target.params.lastPhaseSize += target.params.lastPhase === phase ? 1 : 0;

                // Exec
                this.network.deployScript(script, server, target, threads, ...args);
            }
            this.ns.print(target.name + " started " + target.params.mode + " mode");
            this.ns.print("Attack on " + target.name + " started");
            attackStarted = true;
            this.network.resetNetwork();
        }
        this.network.resetReservedRAM();
        return attackStarted;
    }

    /**
    * Create loop to deploy continuously
    * @return {Promise<void>}
    */
    async deploy() {
        // Clean all data from the default port
        this.ns.clearPort(DEFAULT_PORT);
        // Iterate over queue (all targets in this moment)
        let queueSize = this.network.getQueueSize();
        for (let i = 0; i < queueSize; i++) {
            let target = this.network.dequeueTarget();
            if (!this.attemptAttackTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                this.network.enqueueTarget(target);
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
                this.network.resetNetwork();
                this.ns.print("Attack on " + target.name + " stopped");
                // Deploy again
                if (!this.attemptAttackTarget(target)) {
                    this.ns.print("Not enough RAM for " + target.name);
                    this.network.enqueueTarget(target);
                }

                // Try to schedule a queued target
                let queuedTarget = this.network.dequeueTarget();
                if (queuedTarget && !this.attemptAttackTarget(queuedTarget)) {
                    this.ns.print("Not enough RAM for " + queuedTarget.name);
                    this.network.enqueueTarget(queuedTarget);
                }
            }
        }
    }

    /**
     * Get the maximum threads in the pool of servers
     * @param {number[]} serversFreeRAM 
     * @param {number} threadRAM 
     * @returns {number}
     */
    getMaximumThreads(serversFreeRAM, threadRAM) {
        let maximumThreads = 0;
        for (let freeRAM of serversFreeRAM) {
            maximumThreads += Math.floor(freeRAM / threadRAM);
        }
        return maximumThreads;
    }

    /** Calculate how many threads for the strategy
     * @param {Target} target target to attack
     * @param {number[]} serversFreeRAM available RAM in the pool of servers
     * @returns {object|null} calculated params or null if not enough RAM
     */
    calculateParams(target, serversFreeRAM) {
        let hackTime = this.ns.getHackTime(target.name);
        let weakenTime = this.ns.getWeakenTime(target.name);
        let growTime = this.ns.getGrowTime(target.name);
        let weakenHackDelay = -1;
        let hackDelay = -1;
        let growDelay = -1;
        let weakenGrowDelay = -1;
        let mode = null;
        let lastPhase = null;
        let securityLevel = this.ns.getServerSecurityLevel(target.name);
        let minSecurityLevel = this.ns.getServerMinSecurityLevel(target.name);
        let moneyAvailable = this.ns.getServerMoneyAvailable(target.name);
        let maxMoney = this.ns.getServerMaxMoney(target.name);
        let hackThreads = 0;
        let weakenHackThreads = 0;
        let growThreads = 0;
        let weakenGrowThreads = 0;
        
        // Check if prioritize security decrease, money increase or straight up hacking
        if (securityLevel > minSecurityLevel) {
            weakenHackDelay = 0;
            mode = MODES.SECURITY;
            lastPhase = PHASES.WEAKEN_HACK;
        } else if (moneyAvailable < maxMoney) {
            weakenGrowDelay = 0;
            growDelay = (weakenTime - growTime) - BATCH_INTERVAL;
            mode = MODES.MONEY;
            lastPhase = PHASES.WEAKEN_GROW;
        } else {
            weakenHackDelay = 0;
            hackDelay = (weakenTime - hackTime) - BATCH_INTERVAL;
            growDelay = (weakenTime - growTime) + BATCH_INTERVAL;
            weakenGrowDelay = ((growDelay + growTime) - weakenTime) + BATCH_INTERVAL;
            mode = MODES.STABLE;
            lastPhase = PHASES.WEAKEN_GROW;
        }

        // Security mode: all threads to weaken
        if (mode === MODES.SECURITY) {
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, this.network.scripts.weaken.ram);
            // Not enough threads for strategy
            if (maximumThreads <= 0) {
                return null;
            }
            // Needed threads for maximum security decrease
            let neededThreads = Math.ceil((securityLevel - minSecurityLevel) / this.ns.weakenAnalyze(1));
            weakenHackThreads = neededThreads;
            if (maximumThreads < neededThreads) {
                weakenHackThreads = maximumThreads;
            }
        }

        // Money mode: most threads to grow, with security fixed with weaken
        else if (mode === MODES.MONEY) {
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram);
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, maxRAM);
            let ratioGrowWeaken = this.ns.weakenAnalyze(1) / this.ns.growthAnalyzeSecurity(1);
            let growPerBlock = Math.floor(ratioGrowWeaken);
            let cycleThreads = growPerBlock + 1;
            let maximumBlocks = Math.floor(maximumThreads / cycleThreads);
            // Not enough blocks for strategy
            if (maximumBlocks <= 0) {
                return null;
            }
            let multiplier = maxMoney / (moneyAvailable === 0 ? 1 : moneyAvailable);
            let neededGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, multiplier));
            // Needed blocks for maximum money increase
            let neededBlocks = Math.ceil(neededGrowThreads / growPerBlock)

            growThreads = neededGrowThreads;
            weakenGrowThreads = neededBlocks;
            let totalThreads = growThreads + weakenGrowThreads;
            if (totalThreads > maximumThreads) {
                growThreads = maximumBlocks * growPerBlock;
                weakenGrowThreads = maximumBlocks;
            }
        }

        // Stable mode: balance to keep security and money stable while hacking
        else {
            let found = false;
            let hackFraction = START_HACK_FRACTION;
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram, this.network.scripts.hack.ram);
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, maxRAM);
            // Try to get the largest quantity possible
            while (hackFraction > 0) {
                let tmpHackThreads = Math.max(1, Math.floor(hackFraction / this.ns.hackAnalyze(target.name)));
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(target.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1));
                let tmpGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, growFactor));
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads) / this.ns.weakenAnalyze(1));

                let totalThreads = tmpHackThreads + tmpGrowThreads + tmpWeakenHackThreads + tmpWeakenGrowThreads;

                if (totalThreads < maximumThreads) {
                    hackThreads = tmpHackThreads;
                    weakenHackThreads = tmpWeakenHackThreads
                    growThreads = tmpGrowThreads;
                    weakenGrowThreads = tmpWeakenGrowThreads;
                    found = true;
                    break;
                }
                hackFraction -= HACK_FRACTION_STEP;
            }
            if (!found) {
                return null;
            }
        }

        // Keep important params for batches strategy
        let params = {
            phases: {
                weakenHack: {
                    delay: weakenHackDelay,
                    threads: weakenHackThreads,
                    script: this.network.scripts.weaken
                },
                hack: {
                    delay: hackDelay,
                    threads: hackThreads,
                    script: this.network.scripts.hack
                },
                grow: {
                    delay: growDelay,
                    threads: growThreads,
                    script: this.network.scripts.grow
                },
                weakenGrow: {
                    delay: weakenGrowDelay,
                    threads: weakenGrowThreads,
                    script: this.network.scripts.weaken
                }
            },
            lastPhase: lastPhase,
            lastPhaseSize: 0,
            lastPhaseCount: 0,
            mode: mode
        }
        return params;
    }
}