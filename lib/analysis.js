// File: analysis.js

import { Utils } from "lib/utils";

export class Analysis {
    /**
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
        this.settings = null;
        this.utils = new Utils(ns);
    }

    /**
     * Execute analysis on target
     * @param {number} availableRam
     * @param {number} hackScriptRam
     * @param {number} weakenScriptRam
     * @param {number} growScriptRam  
     * @param {string} target
     * @returns {object}
     */
    executeAnalysis(availableRam, hackScriptRam, weakenScriptRam, growScriptRam, target) {
        let moneyAvailable = this.ns.getServerMoneyAvailable(target);
        let security = this.ns.getServerSecurityLevel(target);
        let maxMoney = this.ns.getServerMaxMoney(target);
        let minSecurity = this.ns.getServerMinSecurityLevel(target);

        let settings = {
            // Target name
            target: target,

            // Initial state and target values
            money: moneyAvailable,
            security: security,
            targetMoney: maxMoney,
            targetSecurity: minSecurity,

            // Concurrency Limit
            availableRam: availableRam,
            hackScriptRam: hackScriptRam,
            weakenScriptRam: weakenScriptRam,
            growScriptRam: growScriptRam,

        };

        let state = {
            threads: {
                hack: 0,
                weaken: 0,
                grow: 0
            }
        }

        const targetSec = (settings.security - settings.targetSecurity / (100 - settings.targetMoney));
        const targetMon = settings.money / settings.targetMoney;
        let percentWeaken =
            targetSec <= 0.1 ? 0.33 : 0.33 + (0.57 * (targetSec - 0.1)) / 0.9;
        let percentGrow = targetMon >= 0.9 ? 0.1 : 0.67 - (0.57 * targetMon) / 0.9;
        let percentHack = 0;

        percentWeaken = Math.max(Math.min(0.9, percentWeaken), 0.33);
        percentGrow = Math.max(Math.min(1 - percentWeaken, percentGrow), 0.1);
        percentHack = percentWeaken + percentGrow >= 1 ? 0 : 1 - percentWeaken - percentGrow;

        state.threads.hack = Math.floor((settings.availableRam / settings.hackScriptRam) * percentHack);
        state.threads.weaken = Math.floor((settings.availableRam / settings.weakenScriptRam) * percentWeaken);
        state.threads.grow = Math.floor((settings.availableRam / settings.growScriptRam) * percentGrow);

        return state;
    }
}