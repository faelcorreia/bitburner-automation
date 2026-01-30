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
const DEFAULT_HACK_FRACTION = 0.1;
const DEFAULT_HACK_FRACTION_STEP = 0.1;

const BANNER = `
██╗  ██╗██╗    ██╗ ██████╗ ██╗    ██╗
██║  ██║██║    ██║██╔════╝ ██║    ██║
███████║██║ █╗ ██║██║  ███╗██║ █╗ ██║
██╔══██║██║███╗██║██║   ██║██║███╗██║
██║  ██║╚███╔███╔╝╚██████╔╝╚███╔███╔╝
╚═╝  ╚═╝ ╚══╝╚══╝  ╚═════╝  ╚══╝╚══╝ 
`;

class HWGW {
    /** @param {NS} ns */
    constructor(ns) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.utils.killOthers();
        this.usableServers = {};
        this.targets = {};

        let servers = this.utils.getServers();
        let usableServersSorted = [];
        let targetsSorted = [];

        // Determine which servers have available RAM
        for (var server in servers) {
            this.utils.killHackingScripts(server);
            if (this.utils.isServerUsable(server, "hwgw")) {
                this.utils.copyScriptsToServer(server);
                this.usableServers[server] = {
                    name: server,
                    availableRam: this.utils.getAvailableRam(server),
                    targets: []
                };
            }
        }
        usableServersSorted = Object.keys(this.usableServers);
        usableServersSorted.sort((a, b) => this.usableServers[b].availableRam - this.usableServers[a].availableRam);

        // Determine which servers can be hacked
        for (var server in servers) {
            if (this.utils.isServerHackable(server)) {
                this.targets[server] = {
                    name: server,
                    times: this.calculateTimes(server),
                    servers: []
                };
            }
        }
        targetsSorted = Object.keys(this.targets);
        targetsSorted.sort((a, b) => this.targets[b].times.moneyRate - this.targets[a].times.moneyRate)

        this.utils.scheduleServers(this.usableServers, usableServersSorted, this.targets, targetsSorted);
    }

    /**
     * Calculate times to HWGW batch strategy
     * @param {string} targetName target name to calculate times
     * @returns {object} times object 
     */
    calculateTimes(targetName) {
        let hackTime = this.ns.getHackTime(targetName);
        let weakenTime = this.ns.getWeakenTime(targetName);
        let growTime = this.ns.getGrowTime(targetName);
        let weakenHackDelay = -1;
        let hackDelay = -1;
        let growDelay = -1;
        let weakenGrowDelay = -1;
        let mode = null;
        let last = null;

        if (this.ns.getServerSecurityLevel(targetName) > this.ns.getServerMinSecurityLevel(targetName)) {
            weakenHackDelay = 0;
            mode = MODES.SECURITY;
            last = PHASES.WEAKEN_HACK;
        } else if (this.ns.getServerMoneyAvailable(targetName) < this.ns.getServerMaxMoney(targetName)) {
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
        let times = {
            weakenHackDelay: weakenHackDelay,
            hackDelay: hackDelay,
            growDelay: growDelay,
            weakenGrowDelay: weakenGrowDelay,
            mode: mode,
            last: last,
            moneyRate: (this.ns.hackAnalyze(targetName) * this.ns.getServerMaxMoney(targetName)) / stableCycleTime
        }
        return times;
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
            this.ns.tprint("Not possible to start " + path + " on " + serverName + " with " + args);
        }
    }

    /**
     * Deploy HWGW batch strategy to one server to one target
     * @param {object} server server object to deploy
     * @param {object} target target object to be hacked
     * @param {number} allocatedRam allocated ram for scripts
     */
    deployOne(server, target, allocatedRam) {
        let hackingScripts = this.utils.getHackingScripts();
        let args = ["--target", target.name, "--delay", 0, "--phase", "", "--port", DEFAULT_PORT, "--server", server.name];
        let hackThreads = 0;
        let weakenHackThreads = 0;
        let growThreads = 0;
        let weakenGrowThreads = 0;
        let mode = target.times.mode;
        // Security mode: all threads to weaken
        if (mode === MODES.SECURITY) {
            weakenHackThreads = Math.floor(allocatedRam / hackingScripts.hwgwWeaken.ram);
        }
        // Money mode: most threads to grow, with security fixed with weaken
        else if (mode === MODES.MONEY) {
            let ratioGrowWeaken = this.ns.weakenAnalyze(1) / this.ns.growthAnalyzeSecurity(1);
            let growPerBlock = Math.floor(ratioGrowWeaken);
            let cycleRam = (hackingScripts.hwgwGrow.ram * growPerBlock) + hackingScripts.hwgwWeaken.ram;
            let blocks = Math.max(1, Math.floor(allocatedRam / cycleRam));
            growThreads = blocks * growPerBlock;
            weakenGrowThreads = blocks;
            let totalRam =
                growThreads * hackingScripts.hwgwGrow.ram +
                weakenGrowThreads * hackingScripts.hwgwWeaken.ram;
            if (totalRam > allocatedRam) {
                this.ns.tprint("Money mode for \"" + target.name + "\" not possible on server \"" + server.name + "\": " + this.ns.formatRam(totalRam) + " > " + this.ns.formatRam(allocatedRam));
                growThreads = 0;
                weakenGrowThreads = 0;
            }
        }
        // Stable mode: balance to keep security and money stable while hacking
        else {
            let found = false;
            let totalRam = 0;
            let hackFraction = DEFAULT_HACK_FRACTION;
            let i = 0;
            // Try to get all the money or break if allocated RAM is not enough
            while (hackFraction < 1) {
                let tmpHackThreads = Math.max(1, Math.floor(hackFraction / this.ns.hackAnalyze(target.name)));
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(target.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1));
                let tmpGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, growFactor, this.ns.getServer(server.name).cpuCores));
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads) / this.ns.weakenAnalyze(1));

                totalRam =
                    tmpHackThreads * hackingScripts.hwgwHack.ram +
                    tmpGrowThreads * hackingScripts.hwgwGrow.ram +
                    tmpWeakenHackThreads * hackingScripts.hwgwWeaken.ram +
                    tmpWeakenGrowThreads * hackingScripts.hwgwWeaken.ram;

                if (totalRam > allocatedRam) {
                    break;
                }
                hackThreads = tmpHackThreads;
                weakenHackThreads = tmpWeakenHackThreads
                growThreads = tmpGrowThreads;
                weakenGrowThreads = tmpWeakenGrowThreads;
                hackFraction += DEFAULT_HACK_FRACTION_STEP;
                found = true;
            }
            if (!found) {
                this.ns.tprint("Stable mode for \"" + target.name + "\" not possible on server \"" + server.name + "\": " + this.ns.formatRam(totalRam) + " > " + this.ns.formatRam(allocatedRam));
            }
        }
        if (weakenHackThreads > 0) {
            args[3] = target.times.weakenHackDelay;
            args[5] = PHASES.WEAKEN_HACK;
            this.exec(hackingScripts.hwgwWeaken.path, server.name, weakenHackThreads, ...args);
        }
        if (weakenGrowThreads > 0) {
            args[3] = target.times.weakenGrowDelay;
            args[5] = PHASES.WEAKEN_GROW;
            this.exec(hackingScripts.hwgwWeaken.path, server.name, weakenGrowThreads, ...args);
        }
        if (growThreads > 0) {
            args[3] = target.times.growDelay;
            args[5] = PHASES.GROW;
            this.exec(hackingScripts.hwgwGrow.path, server.name, growThreads, ...args);
        }
        if (hackThreads > 0) {
            args[3] = target.times.hackDelay;
            args[5] = PHASES.HACK;
            this.exec(hackingScripts.hwgwHack.path, server.name, hackThreads, ...args);
        }
    }

    /**
     * Create loop to deploy continuously
     */
    async deploy() {
        this.ns.clearPort(DEFAULT_PORT);
        if (Object.keys(this.usableServers).length > 0) {
            for (let serverName in this.usableServers) {
                let server = this.usableServers[serverName];
                let allocatedRam = server.availableRam / server.targets.length;
                for (let i = 0; i < server.targets.length; i++) {
                    let target = server.targets[i];
                    this.deployOne(server, target, allocatedRam);
                }
            }
            while (true) {
                let finished = this.ns.readPort(DEFAULT_PORT);
                if (finished === "NULL PORT DATA") {
                    await this.ns.sleep(DEFAULT_INTERVAL);
                    continue;
                }
                finished = finished.split("|");
                let finishedServerName = finished[0];
                let finishedTargetName = finished[1];
                let finishedAction = finished[2];
                let server = this.usableServers[finishedServerName];
                let target = this.targets[finishedTargetName];
                if (finishedAction === target.times.last) {
                    // Wait a little bit
                    await this.ns.sleep(DEFAULT_INTERVAL);
                    // Recalculate times
                    target.times = this.calculateTimes(finishedTargetName);
                    // Recalculate RAM
                    let allocatedRam = server.availableRam / server.targets.length;
                    // Deploy again
                    this.deployOne(server, target, allocatedRam);
                }
            }
        } else {
            this.ns.tprint("No usable server available for HWGW strategy");
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let hwgw = new HWGW(ns);
    ns.tprint("Using " + ns.formatRam(hwgw.utils.getCurrentScriptRAMUsage()) + " of RAM");
    await hwgw.deploy();
}