// File: hacknet.js

import { Utils } from "lib/utils";

export class Hacknet {
    constructor(ns, print) {
        this.ns = ns;
        this.print = print;
    }
    /**
     * Manage hacknet, buying and upgrading nodes
     * @param {number} budget 
     * @returns {number}
     */
    manageHacknet(budget) {
        var utils = new Utils(this.ns);

        var isFormulasPresent = utils.isFormulasPresent();
        if (!isFormulasPresent) {
            this.print("Formulas.exe is not present. Most cheap upgrade will be used.");
        } else {
            this.print("Formulas.exe is present. Effectiveness analysis will be used.");
        }

        var spent = 0;

        var maxRam = 64;
        var maxLevel = 200;
        var maxCores = 16;
        if (isFormulasPresent) {
            maxRam = this.ns.formulas.hacknetNodes.constants().MaxRam;
            maxLevel = this.ns.formulas.hacknetNodes.constants().MaxLevel;
            maxCores = this.ns.formulas.hacknetNodes.constants().MaxCores;
        }
        var moneyGainRate = this.ns.formulas.hacknetNodes.moneyGainRate;

        var invested = Number.POSITIVE_INFINITY;
        var upgraded = new Set();
        var purchased = new Set();
        while (spent < budget && invested != 0) {
            var totalNumNodes = this.ns.hacknet.numNodes();
            var allEffectiveness = [];
            var invested = 0;

            // Check upgrade effectiveness
            for (var i = 0; i < totalNumNodes; i++) {
                var stats = this.ns.hacknet.getNodeStats(i);
                var effectiveness = {
                    index: i,
                    ram: 0,
                    level: 0,
                    core: 0
                };
                var ramUpgradeCost = this.ns.hacknet.getRamUpgradeCost(i);
                var levelUpgradeCost = this.ns.hacknet.getLevelUpgradeCost(i);
                var coreUpgradeCost = this.ns.hacknet.getCoreUpgradeCost(i);
                var currentRate = null;
                if (isFormulasPresent) {
                    currentRate = moneyGainRate(stats.level, stats.ram, stats.cores);
                }
                if (stats.ram < maxRam) {
                    var upgradeRate = currentRate != null ? moneyGainRate(stats.level, stats.ram * 2, stats.cores) - currentRate : 1;
                    effectiveness.ram = upgradeRate / ramUpgradeCost;
                }
                if (stats.level < maxLevel) {
                    var rateUpgrade = currentRate != null ? moneyGainRate(stats.level + 1, stats.ram, stats.cores) - currentRate : 1;
                    effectiveness.level = rateUpgrade / levelUpgradeCost;
                }
                if (stats.cores < maxCores) {
                    var rateUpgrade = currentRate != null ? moneyGainRate(stats.level, stats.ram, stats.cores + 1) - currentRate : 1;
                    effectiveness.core = rateUpgrade / coreUpgradeCost;
                }

                allEffectiveness.push({
                    index: i,
                    value: effectiveness.ram,
                    type: "ram",
                    cost: ramUpgradeCost
                });
                allEffectiveness.push({
                    index: i,
                    value: effectiveness.level,
                    type: "level",
                    cost: levelUpgradeCost
                });
                allEffectiveness.push({
                    index: i,
                    value: effectiveness.core,
                    type: "core",
                    cost: coreUpgradeCost
                });
            }

            // Check purchase effectiveness
            var numNodes = this.ns.hacknet.numNodes();
            var maxNumNodes = this.ns.hacknet.maxNumNodes();
            if (numNodes < maxNumNodes) {
                allEffectiveness.push({
                    index: null,
                    value: Number.NEGATIVE_INFINITY,
                    type: "purchase",
                    cost: this.ns.hacknet.getPurchaseNodeCost()
                })
            }

            allEffectiveness.sort((a, b) => b.value - a.value)
            for (var i = 0; i < allEffectiveness.length; i++) {
                var electedServer = allEffectiveness[i].index;
                var electedUpgrade = allEffectiveness[i].type;
                var effectiveness = allEffectiveness[i].value;
                var upgradeCost = allEffectiveness[i].cost;
                if (effectiveness != 0 && spent + upgradeCost <= budget) {
                    if (electedUpgrade == "ram") {
                        this.ns.hacknet.upgradeRam(electedServer);
                        upgraded.add(electedServer);
                    } else if (electedUpgrade == "level") {
                        this.ns.hacknet.upgradeLevel(electedServer);
                        upgraded.add(electedServer);
                    } else if (electedUpgrade == "core") {
                        this.ns.hacknet.upgradeCore(electedServer);
                        upgraded.add(electedServer);
                    } else if (electedUpgrade == "purchase") {
                        this.ns.hacknet.purchaseNode();
                        purchased.add(electedServer);
                    }
                    spent += upgradeCost;
                    invested += 1;
                }
            }
        }

        if (Array.from(upgraded).length > 0) {
            this.print("Total of " + Array.from(upgraded).length + " Hacknet node(s) upgraded in this run");
        }
        if (Array.from(purchased).length > 0) {
            this.print("Total of " + Array.from(purchased).length + " Hacknet node(s) purchased in this run");
        }

        // Returns value used by script
        return spent;
    }
}