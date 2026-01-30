// File: hwgw.js

import { Utils } from "lib/utils";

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
// Deploy mode
const DEPLOY_MODES = Object.freeze({
    SINGLE: "single",
    MULTIPLE: "multiple"
})
const DEFAULT_HACK_FRACTION = 0.99;
const DEFAULT_HACK_FRACTION_STEP = 0.1;
const LOG_DISABLED_METHODS = [
    "sleep",
    "getServerMaxRam",
    "getServerUsedRam"
];

const BANNER = `
██╗  ██╗██╗    ██╗ ██████╗ ██╗    ██╗
██║  ██║██║    ██║██╔════╝ ██║    ██║
███████║██║ █╗ ██║██║  ███╗██║ █╗ ██║
██╔══██║██║███╗██║██║   ██║██║███╗██║
██║  ██║╚███╔███╔╝╚██████╔╝╚███╔███╔╝
╚═╝  ╚═╝ ╚══╝╚══╝  ╚═════╝  ╚══╝╚══╝ 
`;

class HWGW {
    /**
     * Constructor
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
        for (let i in LOG_DISABLED_METHODS) {
            ns.disableLog(LOG_DISABLED_METHODS[i]);
        };
        this.utils = new Utils(ns);
        this.utils.killOthers();
        this.usableServers = {};
        this.targets = {};
        this.usableServersSorted = [];
        this.targetsSorted = [];
        this.refreshServers(true);
    }

    refreshServers(reset_network = false) {
        this.servers = this.utils.getServers()
        this.networkRam = 0;

        // Determine which servers have available RAM
        for (let server in this.servers) {
            if (reset_network) {
                this.utils.killHackingScripts(server);
            }
            if (this.utils.isServerUsable(server, "hwgw")) {
                if (reset_network) {
                    this.utils.copyScriptsToServer(server);
                }
                let availableRam = this.utils.getAvailableRam(server);
                if (!(server in this.usableServers)) {
                    this.usableServers[server] = {
                        name: server,
                        availableRam: null
                    };
                }
                this.usableServers[server].availableRam = availableRam;
                this.networkRam += availableRam;
            }
        }
        this.usableServersSorted = Object.keys(this.usableServers);
        this.usableServersSorted.sort((a, b) => {
            this.usableServers[b].availableRam - this.usableServers[a].availableRam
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
        this.targetsSorted.sort((a, b) => {
            if (this.targets[a].params.stableCycleTime >= 5 * 60 * 1000) {
                return 1;
            }
            if (this.targets[b].params.stableCycleTime >= 5 * 60 * 1000) {
                return -1;
            }
            this.targets[b].params.moneyRate - this.targets[a].params.moneyRate;
        })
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
        let stableCycleTime = weakenTime + (weakenGrowDelay);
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
            moneyRate: (this.ns.hackAnalyze(targetName) * moneyAvailable) / stableCycleTime
        }
        target.params = params;
    }

    #calculateNetworkRam() {
        this.networkRam = 0;
        for (let serverName in this.usableServers) {
            let server = this.usableServers[serverName];
            let availableRam = this.utils.getAvailableRam(serverName);
            server.availableRam = availableRam;
            this.networkRam += availableRam;
        }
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
            let maximumThreads = Math.floor(this.networkRam / hackingScripts.hwgwWeaken.ram);
            if (maximumThreads <= 0) {
                return false;
            }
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
            let maximumBlocks = Math.floor(this.networkRam / cycleRam);
            if (maximumBlocks <= 0) {
                return false;
            }
            let neededGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, target.params.maxMoney / target.params.moneyAvailable));
            let neededBlocks = Math.ceil(neededGrowThreads / growPerBlock)

            growThreads = neededGrowThreads;
            weakenGrowThreads = neededBlocks;
            let totalRam =
                growThreads * hackingScripts.hwgwGrow.ram +
                weakenGrowThreads * hackingScripts.hwgwWeaken.ram;
            if (totalRam > this.networkRam) {
                growThreads = maximumBlocks * growPerBlock;
                weakenGrowThreads = maximumBlocks;
            }
        }
        // Stable mode: balance to keep security and money stable while hacking
        else {
            let found = false;
            let totalRam = 0;
            let hackFraction = DEFAULT_HACK_FRACTION;
            // Try to get all the money or break if allocated RAM is not enough
            while (hackFraction > 0) {
                let tmpHackThreads = Math.max(1, Math.floor(hackFraction / this.ns.hackAnalyze(target.name)));
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(target.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1));
                let tmpGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, growFactor));
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads) / this.ns.weakenAnalyze(1));

                totalRam =
                    tmpHackThreads * hackingScripts.hwgwHack.ram +
                    tmpGrowThreads * hackingScripts.hwgwGrow.ram +
                    tmpWeakenHackThreads * hackingScripts.hwgwWeaken.ram +
                    tmpWeakenGrowThreads * hackingScripts.hwgwWeaken.ram;

                if (totalRam < this.networkRam) {
                    hackThreads = tmpHackThreads;
                    weakenHackThreads = tmpWeakenHackThreads
                    growThreads = tmpGrowThreads;
                    weakenGrowThreads = tmpWeakenGrowThreads;
                    found = true;
                }
                hackFraction -= DEFAULT_HACK_FRACTION_STEP;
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
     * Deploy attack to target on the network
     * @param {object} target target
     * @returns {boolean} if threads were scheduled
     */
    deployTarget(target) {
        // Recalculate network RAM
        this.#calculateNetworkRam();
        this.#calculateParams(target);
        let threadsRet = this.#calculateThreads(target);
        if (!threadsRet) {
            return false;
        }
        let deploySchedule = [];
        let notScheduledThreads = 0;
        let availableRam = {};
        for (let phase in target.params.phases) {
            let phaseThreads = target.params.phases[phase].threads;
            notScheduledThreads += phaseThreads;
            if (phaseThreads == 0) {
                continue;
            }
            for (let i in this.usableServersSorted) {
                let serverName = this.usableServersSorted[i];
                let server = this.usableServers[serverName];
                if (!(serverName in availableRam)) {
                    availableRam[serverName] = server.availableRam;
                }
                let maximumThreads = Math.floor(availableRam[serverName] / target.params.phases[phase].script.ram);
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
                availableRam[serverName] -= scheduledThreads * target.params.phases[phase].script.ram;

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

            this.exec(script.path, serverName, threads, ...args);

            this.#calculateNetworkRam();
        }
        return true;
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
            this.ns.tprint("Not possible to start " + path + " on " + serverName + " with " + threads + " threads and args " + args);
        }
    }

    /**
    * Create loop to deploy continuously
    * @param {DEPLOY_MODES} deployMode 
    */
    async deploy(deployMode) {
        let queue = [];
        let lastCount = {};
        // Clean all data from the default port
        this.ns.clearPort(DEFAULT_PORT);
        // Iterate over all targets
        let subTargets = deployMode === DEPLOY_MODES.SINGLE ? this.targetsSorted.slice(0, 1) : this.targetsSorted;
        for (let i in subTargets) {
            let targetName = subTargets[i];
            lastCount[targetName] = 0;
            let target = this.targets[targetName];
            if (!this.deployTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                queue.push(target);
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
            let target = this.targets[finishedTargetName];
            lastCount[finishedTargetName] += finishedPhase == target.params.last ? 1 : 0;
            if (lastCount[finishedTargetName] == target.params.lastCount) {
                lastCount[finishedTargetName] = 0;
                // Wait a little bit
                await this.ns.sleep(DEFAULT_INTERVAL);
                // Deploy again
                if (!this.deployTarget(target)) {
                    this.ns.print("Not enough RAM for " + target.name);
                    queue.push(target);
                }
                // Try to schedule a queued target after phase finished
                let queuedTarget = queue.shift();
                if (queuedTarget && !this.deployTarget(queuedTarget)) {
                    this.ns.print("Not enough RAM for " + queuedTarget.name);
                    queue.push(queuedTarget);
                }
                this.ns.print("Queue: " + queue);
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let hwgw = new HWGW(ns);
    ns.tprint("Using " + ns.formatRam(hwgw.utils.getCurrentScriptRAMUsage()) + " of RAM");

    let cmd = ns.flags([
        ["mode", DEPLOY_MODES.MULTIPLE]
    ])
    let deployMode = cmd.mode;

    await hwgw.deploy(deployMode);
};