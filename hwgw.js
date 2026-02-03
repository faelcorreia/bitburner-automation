// File: hwgw.js

import { Utils } from "lib/utils";
import { Figlet } from "vendor/figlet";

// Default interval to use between phases
const DEFAULT_INTERVAL = 200;
// Default port to sync batch finish
const DEFAULT_PORT = 1337;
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
// Maximum stable cycle time in millis
const MAXIMUM_STABLE_CYCLE_TIME = 5 * 60 * 1000;
const START_HACK_FRACTION = 0.90;
const HACK_FRACTION_STEP = 0.01;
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
const BANNER = "\n" + Figlet.write("HWGW", "ansishadow");

class HWGW {
    /**
     * Constructor
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
        // Disable spamming methods on log
        for (let i in LOG_DISABLED_METHODS) {
            ns.disableLog(LOG_DISABLED_METHODS[i]);
        };
        this.utils = new Utils(ns);
        this.utils.killOthers();

        // Important objects
        this.usableServers = {};
        this.targets = {};
        this.usableServersSorted = [];
        this.targetsSorted = [];
        this.queue = [];
        this.idle = new Set();
        this.lastCount = {};
        // Targets currently being attacked (set of target names)
        this.attackingTargets = new Set();

        // Refresh network data, but resetting everything
        this.#refreshNetwork(true);
    }

    /**
     * Add target to queue
     * @param {string} targetName target name
     * @returns {boolean} if target was added to the queue
     */
    addTargetToQueue(targetName) {
        if (targetName in this.queue) {
            return false;
        }
        this.queue.push(targetName);
        this.idle.delete(targetName);
        return true;
    }

    /**
     * Get target from the queue
     * @returns {string} first target on queue
     */
    getTargetFromQueue() {
        if (this.queue.length == 0) {
            return null;
        }

        let targetName = this.queue.shift();
        this.idle.add(targetName);
        return targetName;
    }

    /**
     * Returns true if all targets with stableCycleTime < MAXIMUM_STABLE_CYCLE_TIME
     * are currently being attacked.
     * @returns {boolean}
     */
    #allShortCycleBeingAttacked() {
        for (let targetName in this.targets) {
            let target = this.targets[targetName];
            if (!target.params) continue;
            if (target.params.stableCycleTime < MAXIMUM_STABLE_CYCLE_TIME) {
                if (!this.attackingTargets.has(targetName)) {
                    return false;
                }
            }
        }
        return true;
    }

    #refreshNetwork(resetNetwork = false) {
        this.servers = this.utils.getServers()

        // Determine which servers have available RAM
        for (let serverName in this.servers) {
            if (resetNetwork) {
                this.utils.killHackingScripts(serverName);
            }
            if (this.utils.isServerUsable(serverName, "hwgw")) {
                if (resetNetwork) {
                    this.utils.copyScriptsToServer(serverName);
                }
                if (!(serverName in this.usableServers)) {
                    this.usableServers[serverName] = {
                        name: serverName,
                        availableRam: null
                    };
                }
            }
        }
        this.availableNetworkRam = 0;
        for (let serverName in this.usableServers) {
            let server = this.usableServers[serverName];
            server.availableRam = this.utils.getAvailableRam(serverName);
            this.availableNetworkRam += server.availableRam;
        }

        this.usableServersSorted = Object.keys(this.usableServers);
        this.usableServersSorted.sort((a, b) => {
            if (this.ns.getServer(a).cpuCores != this.ns.getServer(b).cpuCores) {
                return this.ns.getServer(b).cpuCores - this.ns.getServer(a).cpuCores;
            }
            return this.usableServers[a].availableRam - this.usableServers[b].availableRam;
        });

        // Determine which servers can be hacked
        for (let server in this.servers) {
            if (this.utils.isServerHackable(server)) {
                if (!(server in this.targets)) {
                    let target = {
                        name: server,
                        params: null,
                        servers: []
                    };
                    this.#calculateParams(target);
                    this.targets[server] = target;
                }
            }
        }
        this.targetsSorted = Object.keys(this.targets);
        this.targetsSorted.sort((a, b) => this.targets[b].params.moneyRate - this.targets[a].params.moneyRate);
        for (let i = 0; i < this.targetsSorted.length; i++) {
            let target = this.targets[this.targetsSorted[i]];
            if (this.queue.indexOf(target.name) > -1 || this.idle.has(target.name)) {
                continue;
            }
            if (target.params.stableCycleTime < MAXIMUM_STABLE_CYCLE_TIME) {
                this.addTargetToQueue(target.name);
            } else {
                this.ns.print("Not queueing " + target.name + " in this moment; too long stable cycle time")
            }
        }
    }

    /**
     * Calculate params to HWGW batch strategy
     * @param {object} target target to calculate params
     */
    #calculateParams(target) {
        let targetName = target.name;
        let hackingScripts = this.utils.getHackingScripts();
        let hackTime = this.ns.getHackTime(targetName);
        let weakenTime = this.ns.getWeakenTime(targetName);
        let growTime = this.ns.getGrowTime(targetName);
        let weakenHackDelay = -1;
        let hackDelay = -1;
        let growDelay = -1;
        let weakenGrowDelay = -1;
        let mode = null;
        let last = null;
        let securityLevel = this.ns.getServerSecurityLevel(targetName);
        let minSecurityLevel = this.ns.getServerMinSecurityLevel(targetName);
        let moneyAvailable = this.ns.getServerMoneyAvailable(targetName);
        let maxMoney = this.ns.getServerMaxMoney(targetName);

        // Check if prioritize security decrease, money increase or straight up hacking
        if (securityLevel > minSecurityLevel) {
            weakenHackDelay = 0;
            mode = MODES.SECURITY;
            last = PHASES.WEAKEN_HACK;
        } else if (moneyAvailable < maxMoney) {
            weakenGrowDelay = 0;
            growDelay = (weakenTime - growTime) - DEFAULT_INTERVAL;
            mode = MODES.MONEY;
            last = PHASES.WEAKEN_GROW;
        } else {
            weakenHackDelay = 0;
            hackDelay = (weakenTime - hackTime) - DEFAULT_INTERVAL;
            growDelay = (weakenTime - growTime) + DEFAULT_INTERVAL;
            weakenGrowDelay = ((growDelay + growTime) - weakenTime) + DEFAULT_INTERVAL;
            mode = MODES.STABLE;
            last = PHASES.WEAKEN_GROW;
        }

        // Keep important params for batches strategy
        let stableCycleTime = weakenTime + weakenGrowDelay;
        let params = {
            phases: {
                weakenHack: {
                    delay: weakenHackDelay,
                    threads: 0,
                    script: hackingScripts.hwgwWeaken
                },
                hack: {
                    delay: hackDelay,
                    threads: 0,
                    script: hackingScripts.hwgwHack
                },
                grow: {
                    delay: growDelay,
                    threads: 0,
                    script: hackingScripts.hwgwGrow
                },
                weakenGrow: {
                    delay: weakenGrowDelay,
                    threads: 0,
                    script: hackingScripts.hwgwWeaken
                }
            },
            securityLevel: securityLevel,
            minSecurityLevel: minSecurityLevel,
            moneyAvailable: moneyAvailable,
            maxMoney: maxMoney,
            mode: mode,
            last: last,
            lastCount: 0,
            stableCycleTime: stableCycleTime,
            moneyRate: (this.ns.hackAnalyze(targetName) * maxMoney) / stableCycleTime
        }
        target.params = params;
    }

    /**
     * Calculate how many threads for the strategy
     * @param {object} target target object to be hacked
     */
    #calculateThreads(target) {
        let hackingScripts = this.utils.getHackingScripts();

        let hackThreads = 0;
        let weakenHackThreads = 0;
        let growThreads = 0;
        let weakenGrowThreads = 0;

        let mode = target.params.mode;
        // Security mode: all threads to weaken
        if (mode === MODES.SECURITY) {
            let maximumThreads = Math.floor(this.availableNetworkRam / hackingScripts.hwgwWeaken.ram);
            // Not enough threads for strategy
            if (maximumThreads <= 0) {
                return false;
            }
            // Needed threads for maximum security decrease
            let neededThreads = Math.ceil((target.params.securityLevel - target.params.minSecurityLevel) / this.ns.weakenAnalyze(1));
            weakenHackThreads = neededThreads;
            if (maximumThreads < neededThreads) {
                weakenHackThreads = maximumThreads;
            }
        }

        // Money mode: most threads to grow, with security fixed with weaken
        else if (mode === MODES.MONEY) {
            let ratioGrowWeaken = this.ns.weakenAnalyze(1) / this.ns.growthAnalyzeSecurity(1);
            let growPerBlock = Math.floor(ratioGrowWeaken);
            let cycleRam = (hackingScripts.hwgwGrow.ram * growPerBlock) + hackingScripts.hwgwWeaken.ram;
            let maximumBlocks = Math.floor(this.availableNetworkRam / cycleRam);
            // Not enough blocks for strategy
            if (maximumBlocks <= 0) {
                return false;
            }
            let multiplier = target.params.maxMoney / (target.params.moneyAvailable === 0 ? 1 : target.params.moneyAvailable);
            let neededGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, multiplier));
            // Needed blocks for maximum money increase
            let neededBlocks = Math.ceil(neededGrowThreads / growPerBlock)

            growThreads = neededGrowThreads;
            weakenGrowThreads = neededBlocks;
            let totalRam =
                growThreads * hackingScripts.hwgwGrow.ram +
                weakenGrowThreads * hackingScripts.hwgwWeaken.ram;
            if (totalRam > this.availableNetworkRam) {
                growThreads = maximumBlocks * growPerBlock;
                weakenGrowThreads = maximumBlocks;
            }
        }
        // Stable mode: balance to keep security and money stable while hacking
        else {
            let found = false;
            let totalRam = 0;
            let hackFraction = START_HACK_FRACTION;
            // Try to get all the money or the smallest quantity possible
            while (hackFraction > 0) {
                let tmpHackThreads = Math.max(1, Math.floor(hackFraction / this.ns.hackAnalyze(target.name)));
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(target.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1));
                let rawGrowThreads = this.ns.growthAnalyze(target.name, growFactor);
                // Workaround to prevent undergrown
                let tmpGrowThreads = Math.ceil(rawGrowThreads * 1.05);
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads) / this.ns.weakenAnalyze(1));

                totalRam =
                    tmpHackThreads * hackingScripts.hwgwHack.ram +
                    tmpGrowThreads * hackingScripts.hwgwGrow.ram +
                    tmpWeakenHackThreads * hackingScripts.hwgwWeaken.ram +
                    tmpWeakenGrowThreads * hackingScripts.hwgwWeaken.ram;

                if (totalRam < this.availableNetworkRam) {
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
                return false;
            }
        }
        target.params.phases[PHASES.HACK].threads = hackThreads;
        target.params.phases[PHASES.WEAKEN_HACK].threads = weakenHackThreads;
        target.params.phases[PHASES.GROW].threads = growThreads;
        target.params.phases[PHASES.WEAKEN_GROW].threads = weakenGrowThreads;
        return true;
    }

    /**
     * Attempt to deploy a target using the current network state (no refresh).
     * Returns true if scheduled successfully.
     * @param {object} target
     */
    #attemptDeploy(target) {
        this.lastCount[target.name] = 0;
        this.#calculateParams(target);
        let threadsRet = this.#calculateThreads(target);
        if (!threadsRet) {
            return false;
        }
        let deploySchedule = [];
        let notScheduledThreads = 0;
        let tmpAvailableRam = {};
        // Sort phases by RAM, descending
        let phases = Object.keys(target.params.phases).sort((a, b) => target.params.phases[b].script.ram - target.params.phases[a].script.ram);
        for (let phase of phases) {
            let phaseThreads = target.params.phases[phase].threads;
            if (phaseThreads == 0) {
                continue;
            }
            notScheduledThreads += phaseThreads;
            for (let i in this.usableServersSorted) {
                let serverName = this.usableServersSorted[i];
                let server = this.usableServers[serverName];
                if (!(serverName in tmpAvailableRam)) {
                    tmpAvailableRam[serverName] = server.availableRam;
                }
                // Try to schedule maximum threads on the current server
                let maximumThreads = Math.floor(tmpAvailableRam[serverName] / target.params.phases[phase].script.ram);
                let scheduledThreads = 0;
                if (maximumThreads > 0) {
                    scheduledThreads = phaseThreads;
                    if (maximumThreads < phaseThreads) {
                        scheduledThreads = maximumThreads
                    }
                } else {
                    continue;
                }

                phaseThreads -= scheduledThreads
                notScheduledThreads -= scheduledThreads
                tmpAvailableRam[serverName] -= scheduledThreads * target.params.phases[phase].script.ram;

                deploySchedule.push({
                    serverName: server.name,
                    targetName: target.name,
                    phase: phase,
                    script: target.params.phases[phase].script,
                    threads: scheduledThreads,
                    args: ["--target", target.name, "--delay", target.params.phases[phase].delay, "--phase", phase, "--port", DEFAULT_PORT]
                })
                if (phaseThreads == 0) {
                    break;
                }
            }
        }
        // Can't schedule all threads needed for selected mode 
        if (notScheduledThreads > 0) {
            return false;
        }

        for (let i = 0; i < deploySchedule.length; i++) {
            let script = deploySchedule[i].script;
            let serverName = deploySchedule[i].serverName;
            let threads = deploySchedule[i].threads;
            let args = deploySchedule[i].args;
            let phase = deploySchedule[i].phase;
            target.params.lastCount += target.params.last === phase ? 1 : 0;

            // Exec
            this.exec(script.path, serverName, threads, ...args);

            this.#refreshNetwork();
        }
        this.attackingTargets.add(target.name);
        this.ns.print(target.name + " started " + target.params.mode + " mode");
        return true;
    }

    #scheduleOthers() {
        // If all short-cycle targets are currently being attacked, try to deploy
        // one additional target (using the up-to-date list of targets).
        let queuedNames = new Set(this.queue.map(t => t.name));
        if (this.#allShortCycleBeingAttacked()) {
            for (let i = 0; i < this.targetsSorted.length; i++) {
                let targetName = this.targetsSorted[i];
                if (queuedNames.has(targetName) || this.attackingTargets.has(targetName)) continue;
                let target = this.targets[targetName];
                // Attempt to schedule this target without triggering another refresh
                if (this.#attemptDeploy(target)) {
                    this.ns.print("Extra deploy scheduled for " + targetName);
                }
            }
        }
    }

    /**
     * Deploy attack to target on the network
     * @param {object} target target
     * @returns {boolean} if threads were scheduled
     */
    deployTarget(target) {
        // Refresh network, not resetting current state
        this.#refreshNetwork();

        // Schedule others using available RAM
        this.#scheduleOthers();

        // Mark this target as no longer being attacked (end of batch)
        this.attackingTargets.delete(target.name);
        this.ns.print(target.name + " finished " + target.params.mode + " mode");
        return this.#attemptDeploy(target);
    }

    /**
     * Wrapper for ns.exec
     * @param {string} path 
     * @param {string} serverName 
     * @param {number} threads 
     * @param  {string|number|boolean} args 
     */
    exec(path, serverName, threads, ...args) {
        let pid = this.ns.exec(path, serverName, threads, ...args);
        if (pid == 0) {
            this.ns.print("Not possible to start " + path + " on " + serverName + " with " + threads + " threads and args " + args);
        }
    }

    /**
    * Create loop to deploy continuously
    */
    async deploy() {
        // Clean all data from the default port
        this.ns.clearPort(DEFAULT_PORT);
        // Iterate over queue (all targets in this moment)
        let queueSize = this.queue.length;
        for (let i = 0; i < queueSize; i++) {
            let targetName = this.getTargetFromQueue();
            let target = this.targets[targetName];
            if (!this.deployTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                this.addTargetToQueue(targetName);
            }
        }
        // Schedule others using available RAM
        this.#scheduleOthers();
        while (true) {
            let finished = this.ns.readPort(DEFAULT_PORT);
            if (finished === "NULL PORT DATA") {
                await this.ns.sleep(DEFAULT_INTERVAL);
                continue;
            }
            finished = finished.split("|");
            let finishedTargetName = finished[0];
            let finishedPhase = finished[1];
            let target = this.targets[finishedTargetName];
            this.lastCount[finishedTargetName] += finishedPhase == target.params.last ? 1 : 0;
            // All last phases scheduled finished
            if (this.lastCount[finishedTargetName] == target.params.lastCount) {
                // Wait a little bit
                await this.ns.sleep(DEFAULT_INTERVAL);
                // Deploy again
                if (!this.deployTarget(target)) {
                    this.ns.print("Not enough RAM for " + target.name);
                    this.addTargetToQueue(target.name);
                }
                // Try to schedule a queued target
                let queuedTargetName = this.getTargetFromQueue();
                if (queuedTargetName && !this.deployTarget(this.targets[queuedTargetName])) {
                    this.ns.print("Not enough RAM for " + queuedTargetName);
                    this.addTargetToQueue(queuedTargetName);
                }
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let hwgw = new HWGW(ns);
    ns.tprint("Using " + ns.formatRam(hwgw.utils.getCurrentScriptRAMUsage()) + " of RAM");

    await hwgw.deploy();
};