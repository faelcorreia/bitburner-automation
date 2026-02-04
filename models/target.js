// File: target.js

import { Server } from "models/server";

// Default interval to use between phases
export const BATCH_INTERVAL = 200;
// Modes based on actual security and money
export const MODES = Object.freeze({
    SECURITY: "security",
    MONEY: "money",
    STABLE: "stable"
});
// Phases used in HWGW batch strategy
export const PHASES = Object.freeze({
    WEAKEN_HACK: "weakenHack",
    WEAKEN_GROW: "weakenGrow",
    HACK: "hack",
    GROW: "grow"
});
// Start hack fraction to use
const START_HACK_FRACTION = 0.90;
// Decrease step of hack fraction to fit network
const HACK_FRACTION_STEP = 0.01;

export class Target extends Server {
    /**
     * @param {Server} server 
     * @param {object} scripts
     * */
    constructor(server, scripts) {
        super(server.ns, server.name, server.path);
        this.scripts = scripts;
        this.processed = false;
        this.params = null;
    }

    /** Calculate how many threads for the strategy */
    calculateParams(freeNetworkRAM, cores) {
        let hackTime = this.ns.getHackTime(this.name);
        let weakenTime = this.ns.getWeakenTime(this.name);
        let growTime = this.ns.getGrowTime(this.name);
        let weakenHackDelay = -1;
        let hackDelay = -1;
        let growDelay = -1;
        let weakenGrowDelay = -1;
        let mode = null;
        let lastPhase = null;
        let securityLevel = this.ns.getServerSecurityLevel(this.name);
        let minSecurityLevel = this.ns.getServerMinSecurityLevel(this.name);
        let moneyAvailable = this.ns.getServerMoneyAvailable(this.name);
        let maxMoney = this.ns.getServerMaxMoney(this.name);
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
            let maximumThreads = Math.floor(freeNetworkRAM / this.scripts.hwgwWeaken.ram);
            // Not enough threads for strategy
            if (maximumThreads <= 0) {
                return false;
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
            let ratioGrowWeaken = this.ns.weakenAnalyze(1) / this.ns.growthAnalyzeSecurity(1);
            let growPerBlock = Math.floor(ratioGrowWeaken);
            let cycleRam = (this.scripts.hwgwGrow.ram * growPerBlock) + this.scripts.hwgwWeaken.ram;
            let maximumBlocks = Math.floor(freeNetworkRAM / cycleRam);
            // Not enough blocks for strategy
            if (maximumBlocks <= 0) {
                return false;
            }
            let multiplier = maxMoney / (moneyAvailable === 0 ? 1 : moneyAvailable);
            let neededGrowThreads = Math.ceil(this.ns.growthAnalyze(this.name, multiplier));
            // Needed blocks for maximum money increase
            let neededBlocks = Math.ceil(neededGrowThreads / growPerBlock)

            growThreads = neededGrowThreads;
            weakenGrowThreads = neededBlocks;
            let totalRam =
                growThreads * this.scripts.hwgwGrow.ram +
                weakenGrowThreads * this.scripts.hwgwWeaken.ram;
            if (totalRam > freeNetworkRAM) {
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
                let tmpHackThreads = Math.max(1, Math.floor(hackFraction / this.ns.hackAnalyze(this.name)));
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(this.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1));
                let rawGrowThreads = this.ns.growthAnalyze(this.name, growFactor);
                // Workaround to prevent undergrown
                let tmpGrowThreads = Math.ceil(rawGrowThreads * 1.05);
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads) / this.ns.weakenAnalyze(1));

                totalRam =
                    tmpHackThreads * this.scripts.hwgwHack.ram +
                    tmpGrowThreads * this.scripts.hwgwGrow.ram +
                    tmpWeakenHackThreads * this.scripts.hwgwWeaken.ram +
                    tmpWeakenGrowThreads * this.scripts.hwgwWeaken.ram;

                if (totalRam < freeNetworkRAM) {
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

        // Keep important params for batches strategy
        this.params = {
            phases: {
                weakenHack: {
                    delay: weakenHackDelay,
                    threads: weakenHackThreads,
                    script: this.scripts.hwgwWeaken
                },
                hack: {
                    delay: hackDelay,
                    threads: hackThreads,
                    script: this.scripts.hwgwHack
                },
                grow: {
                    delay: growDelay,
                    threads: growThreads,
                    script: this.scripts.hwgwGrow
                },
                weakenGrow: {
                    delay: weakenGrowDelay,
                    threads: weakenGrowThreads,
                    script: this.scripts.hwgwWeaken
                }
            },
            lastPhase: lastPhase,
            lastPhaseSize: 0,
            lastPhaseCount: 0,
            mode: mode
        }
        return true;
    }

    getStableCycleTime() {
        return this.ns.getWeakenTime(this.name) + (2 * BATCH_INTERVAL);
    }

    getEfficiency() {
        return (this.ns.hackAnalyze(this.name) * this.ns.getServerMaxMoney(this.name)) / this.getStableCycleTime();
    }
}