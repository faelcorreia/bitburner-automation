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
        // Debug object to detect unsynced batches
        this.debug = {};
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
            this.debug[attackId] = {
                target: target.name,
                unsyncedPhases: new Set()
            };
            for (let attack of allocation) {
                let server = attack.server;
                let phase = attack.phase;
                let script = target.params.phases[phase].script;
                let threads = attack.threads;
                let args = [
                    "--target", target.name,
                    "--delay", target.params.phases[phase].delay,
                    "--phase", phase,
                    "--port", Config.HWGW_SYNC_PORT,
                    "--attackId", attackId,
                    "--threads", threads
                ];
                target.params.lastPhaseSize += target.params.lastPhase === phase ? 1 : 0;
                if (!(phase in this.debug[attackId])) {
                    this.debug[attackId][phase] = {
                        expectedTime: target.params.phases[phase].expectedTime + target.params.phases[phase].delay,
                        expectedRet: target.params.phases[phase].expectedRet,
                        actualTime: [],
                        actualRet: [],
                        processes: 0
                    };
                }
                this.debug[attackId][phase].processes += 1;

                // Exec
                this.network.deployScript(script, server, target, threads, ...args);
            }
            this.ns.print(`${target.name} started ${target.params.mode} mode`);
            this.ns.print(`Attack on ${target.name} started`);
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
                this.ns.print(`Not enough RAM for ${target.name}`);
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

            let debug = this.debug[data.attackId];
            if (debug) {
                debug[data.phase].actualTime.push(data.time);
                debug[data.phase].actualRet.push(data.ret);

                let difference = Math.abs(debug[data.phase].expectedTime - data.time);
                if (difference > 100) {
                    debug.unsyncedPhases.add(data.phase)
                }
            }
            // All last phases scheduled finished
            if (target.params.lastPhaseCount === target.params.lastPhaseSize) {
                // Wait a little bit
                await this.ns.sleep(Config.HWGW_INTERVAL);
                // Shows unsynced batches on console
                if (debug) {
                    if (debug.unsyncedPhases.size > 0) {
                        console.log("Unsynced:");
                        console.log(debug);
                    }
                    // Shows stable batches with low money or high security
                    if (target.params.mode === Config.HWGW_MODES.STABLE) {
                        if (this.ns.getServerSecurityLevel(target.name) > this.ns.getServerMinSecurityLevel(target.name)) {
                            console.log("Insufficient stable mode: High security: ");
                            console.log(debug);
                        }
                        if (this.ns.getServerMoneyAvailable(target.name) < this.ns.getServerMaxMoney(target.name)) {
                            console.log("Insufficient stable mode: Low money: ");
                            console.log(debug);
                        }
                    }
                    delete this.debug[data.attackId];
                }
                this.network.resetNetwork();
                this.ns.print(`Attack on ${target.name} stopped`);
                if (!this.attemptAttackTarget(target)) {
                    this.network.enqueueTarget(target);
                }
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
    getMaxThreads(serversFreeRAM, threadRAM) {
        let maxThreads = 0;
        for (let freeRAM of serversFreeRAM) {
            maxThreads += Math.floor(freeRAM / threadRAM);
        }
        return maxThreads;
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
        let expectedHack = this.ns.hackAnalyze(target.name);
        let expectedWeaken = this.ns.weakenAnalyze(1, cores);
        let expectedGrow = 0;

        // Check if prioritize security decrease, money increase or straight up hacking
        if (securityLevel > minSecurityLevel) {
            weakenHackDelay = 0;
            mode = Config.HWGW_MODES.SECURITY;
            lastPhase = Config.HWGW_PHASES.WEAKEN_HACK;
        } else if (moneyAvailable < maxMoney) {
            weakenGrowDelay = 0;
            growDelay = (weakenTime - growTime) - Config.HWGW_INTERVAL;
            if (growDelay < 0) {
                weakenGrowDelay += Math.abs(growDelay);
                growDelay = 0;
            }
            mode = Config.HWGW_MODES.MONEY;
            lastPhase = Config.HWGW_PHASES.WEAKEN_GROW;
        } else {
            weakenHackDelay = 0;
            hackDelay = (weakenTime - hackTime) - Config.HWGW_INTERVAL;
            if (hackDelay < 0) {
                weakenHackDelay += Math.abs(hackDelay);
                hackDelay = 0;
            }
            growDelay = (weakenTime - growTime) + Config.HWGW_INTERVAL;
            weakenGrowDelay = ((growDelay + growTime) - weakenTime) + Config.HWGW_INTERVAL;
            mode = Config.HWGW_MODES.STABLE;
            lastPhase = Config.HWGW_PHASES.WEAKEN_GROW;
        }

        // Security mode: all threads to weaken
        if (mode === Config.HWGW_MODES.SECURITY) {
            let maxThreads = this.getMaxThreads(serversFreeRAM, this.network.scripts.weaken.ram);
            // Not enough threads for strategy
            if (maxThreads <= 0) {
                return null;
            }
            // Needed threads for maximum security decrease
            let neededThreads = Math.ceil((securityLevel - minSecurityLevel) / expectedWeaken);
            weakenHackThreads = neededThreads;
            if (maxThreads < neededThreads) {
                weakenHackThreads = maxThreads;
            }
        }

        // Money mode: most threads to grow, with security fixed with weaken
        else if (mode === Config.HWGW_MODES.MONEY) {
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram);
            let maxThreads = this.getMaxThreads(serversFreeRAM, maxRAM);
            // Get the maximum number of grow threads as it needs to run in one server
            let maxGrowThreads = Math.floor(Math.max(...serversFreeRAM) / this.network.scripts.grow.ram);

            let ratioGrowWeaken = expectedWeaken / this.ns.growthAnalyzeSecurity(1, null, cores);
            let growPerBlock = Math.floor(ratioGrowWeaken);

            let cycleThreads = growPerBlock + 1;
            let maxBlocks = Math.floor(maxThreads / cycleThreads);
            // Not enough blocks for strategy
            if (maxBlocks <= 0) {
                return null;
            }
            let multiplier = maxMoney / (moneyAvailable === 0 ? 1 : moneyAvailable);
            let neededGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, multiplier));
            let neededWeakenGrowThreads = Math.ceil(neededGrowThreads / growPerBlock)

            growThreads = neededGrowThreads;
            weakenGrowThreads = neededWeakenGrowThreads;
            if (neededGrowThreads > maxGrowThreads) {
                growThreads = maxGrowThreads;
                weakenGrowThreads = Math.ceil(maxGrowThreads / growPerBlock);
            }
        }

        // Stable mode: balance to keep security and money stable while hacking
        else {
            // Get the maximum number of grow threads as it needs to run in one server
            let maxGrowThreads = Math.floor(Math.max(...serversFreeRAM) / this.network.scripts.grow.ram);
            // Flag that shows if a valid solution was found
            let found = false;
            let maxRAM = Math.max(this.network.scripts.grow.ram, this.network.scripts.weaken.ram, this.network.scripts.hack.ram);
            let maxThreads = this.getMaxThreads(serversFreeRAM, maxRAM);
            let tmpHackThreads = 0;
            let minHackThreads = 1;
            let maxHackThreads = Math.max(1, Math.floor(1 / expectedHack));
            // Try to get the largest quantity possible
            while (minHackThreads <= maxHackThreads) {
                tmpHackThreads = Math.floor((minHackThreads + maxHackThreads) / 2);
                // If hacking remove all money
                let growFactor = maxMoney / 1;
                // If hacking remove part of the money
                if ((1 - (tmpHackThreads * expectedHack)) > 0) {
                    growFactor = 1 / (1 - (tmpHackThreads * expectedHack));
                }
                let tmpWeakenHackThreads = Math.ceil(this.ns.hackAnalyzeSecurity(tmpHackThreads) / expectedWeaken);
                let tmpGrowThreads = Math.ceil(this.ns.growthAnalyze(target.name, growFactor));
                let tmpWeakenGrowThreads = Math.ceil(this.ns.growthAnalyzeSecurity(tmpGrowThreads, null, cores) / expectedWeaken);

                let tmpTotalThreads = tmpHackThreads + tmpGrowThreads + tmpWeakenHackThreads + tmpWeakenGrowThreads;
                if (tmpTotalThreads < maxThreads && tmpGrowThreads < maxGrowThreads) {
                    hackThreads = tmpHackThreads;
                    weakenHackThreads = tmpWeakenHackThreads
                    growThreads = tmpGrowThreads;
                    weakenGrowThreads = tmpWeakenGrowThreads;
                    expectedGrow = growFactor;
                    found = true;
                    minHackThreads = tmpHackThreads + 1;
                } else {
                    maxHackThreads = tmpHackThreads - 1;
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
                    runInOneServer: false,
                    script: this.network.scripts.weaken,
                    expectedTime: weakenTime,
                    expectedRet: expectedWeaken * weakenHackThreads
                },
                hack: {
                    delay: hackDelay,
                    threads: hackThreads,
                    runInOneServer: false,
                    script: this.network.scripts.hack,
                    expectedTime: hackTime,
                    expectedRet: expectedHack * hackThreads * moneyAvailable
                },
                grow: {
                    delay: growDelay,
                    threads: growThreads,
                    runInOneServer: true,
                    script: this.network.scripts.grow,
                    expectedTime: growTime,
                    expectedRet: expectedGrow,
                },
                weakenGrow: {
                    delay: weakenGrowDelay,
                    threads: weakenGrowThreads,
                    runInOneServer: false,
                    script: this.network.scripts.weaken,
                    expectedTime: weakenTime,
                    expectedRet: expectedWeaken * weakenGrowThreads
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