import { Network } from "core/network";
import { Target } from "models/target";
import * as Config from "config/config";

export class HWGW {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
        this.network = new Network(ns, true, true);

        // Disable spamming methods on log
        for (let i in Config.HWGW_LOG_DISABLED_METHODS) {
            ns.disableLog(Config.HWGW_LOG_DISABLED_METHODS[i]);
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
            allocation.sort((a, b) => Config.HWGW_PHASES_ORDER.indexOf(a.phase) - Config.HWGW_PHASES_ORDER.indexOf(b.phase));
            let attackId = crypto.randomUUID();
            for (let attack of allocation) {
                let server = attack.server;
                let phase = attack.phase;
                let script = target.params.phases[phase].script;
                let threads = attack.threads;
                let args = ["--target", target.name, "--delay", target.params.phases[phase].delay, "--phase", phase, "--port", Config.HWGW_SYNC_PORT, "--id", attackId];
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
     * Try to attack all targets from the queue
     */
    async attemptAttackAllTargets() {
        // Iterate over queue
        let target = null;
        let targets = [];
        do {
            target = this.network.dequeueTarget();
            if (target && !this.attemptAttackTarget(target)) {
                this.ns.print("Not enough RAM for " + target.name);
                targets.push(target);
            }
        } while (target !== undefined);
        for (let target of targets) {
            this.network.enqueueTarget(target);
        }
    }

    /**
    * Create loop to deploy continuously
    * @return {Promise<void>}
    */
    async deploy() {
        // Clean all data from the sync port
        this.ns.clearPort(Config.HWGW_SYNC_PORT);
        this.attemptAttackAllTargets();
        while (true) {
            let data = this.ns.readPort(Config.HWGW_SYNC_PORT);
            if (data === "NULL PORT DATA") {
                await this.ns.sleep(Config.HWGW_INTERVAL);
                continue;
            }
            let target = this.network.getTarget(data.target);
            target.params.lastPhaseCount += data.phase === target.params.lastPhase ? 1 : 0;
            // All last phases scheduled finished
            if (target.params.lastPhaseCount === target.params.lastPhaseSize) {
                // Wait a little bit
                await this.ns.sleep(Config.HWGW_INTERVAL);
                this.network.resetNetwork();
                this.ns.print("Attack on " + target.name + " stopped");
                this.network.enqueueTarget(target);
                this.attemptAttackAllTargets();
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
     * @param {number} cores number of cores the pool of servers have
     * @returns {object|null} calculated params or null if not enough RAM
     */
    calculateParams(target, serversFreeRAM, cores) {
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
            mode = Config.HWGW_MODES.SECURITY;
            lastPhase = Config.HWGW_PHASES.WEAKEN_HACK;
        } else if (moneyAvailable < maxMoney) {
            weakenGrowDelay = 0;
            growDelay = (weakenTime - growTime) - Config.HWGW_INTERVAL;
            mode = Config.HWGW_MODES.MONEY;
            lastPhase = Config.HWGW_PHASES.WEAKEN_GROW;
        } else {
            weakenHackDelay = 0;
            hackDelay = (weakenTime - hackTime) - Config.HWGW_INTERVAL;
            growDelay = (weakenTime - growTime) + Config.HWGW_INTERVAL;
            weakenGrowDelay = ((growDelay + growTime) - weakenTime) + Config.HWGW_INTERVAL;
            mode = Config.HWGW_MODES.STABLE;
            lastPhase = Config.HWGW_PHASES.WEAKEN_GROW;
        }

        // Security mode: all threads to weaken
        if (mode === Config.HWGW_MODES.SECURITY) {
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, this.network.scripts.weaken.ram);
            // Not enough threads for strategy
            if (maximumThreads <= 0) {
                return null;
            }
            // Needed threads for maximum security decrease
            let neededThreads = Math.ceil((securityLevel - minSecurityLevel) / this.ns.weakenAnalyze(1, cores));
            weakenHackThreads = neededThreads;
            if (maximumThreads < neededThreads) {
                weakenHackThreads = maximumThreads;
            }
        }

        // Money mode: most threads to grow, with security fixed with weaken
        else if (mode === Config.HWGW_MODES.MONEY) {
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram);
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, maxRAM);
            let ratioGrowWeaken = this.ns.weakenAnalyze(1, cores) / this.ns.growthAnalyzeSecurity(1, null, cores);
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
            let hackFraction = Config.HWGW_START_HACK_FRACTION;
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram, this.network.scripts.hack.ram);
            let maximumThreads = this.getMaximumThreads(serversFreeRAM, maxRAM);
            let startHackThreads = Math.max(1, Math.floor(Config.HWGW_START_HACK_FRACTION / this.ns.hackAnalyze(target.name)));
            let tmpHackThreads = startHackThreads;
            // Try to get the largest quantity possible
            while (tmpHackThreads > 0) {
                let growFactor = 1 / (1 - (tmpHackThreads * this.ns.hackAnalyze(target.name)));
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / this.ns.weakenAnalyze(1, cores));
                let tmpGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, growFactor));
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads, null, cores) / this.ns.weakenAnalyze(1, cores));

                let totalThreads = tmpHackThreads + tmpGrowThreads + tmpWeakenHackThreads + tmpWeakenGrowThreads;

                if (totalThreads < maximumThreads) {
                    hackThreads = tmpHackThreads;
                    weakenHackThreads = tmpWeakenHackThreads
                    growThreads = tmpGrowThreads;
                    weakenGrowThreads = tmpWeakenGrowThreads;
                    found = true;
                    break;
                }
                if (tmpHackThreads > 1) {
                    tmpHackThreads -= Math.round(startHackThreads / Config.HWGW_HACK_THREADS_STEPS);
                    tmpHackThreads = Math.max(1, tmpHackThreads);
                } else {
                    tmpHackThreads = 0;
                }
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