// File: servers.js

import { Utils } from "./utils";

// Default parameters
const PURCHASE_SIZE = 32;

export class Servers {
    /**
     * @param {NS} ns 
     * @param {Function} printMethod 
     */
    constructor(ns, printMethod) {
        this.ns = ns;
        this.print = printMethod;
        this.utils = new Utils(ns);
    }

    /**
     * Manage servers, purchasing and upgrading
     * @param {number} budget 
     * @returns {number}
     */
    manageServers(budget) {
        var spent = 0;

        var maxPurchasedServers = this.ns.getPurchasedServerLimit();

        var invested = Number.POSITIVE_INFINITY;
        var upgraded = new Set();
        var purchased = new Set();
        while (spent < budget && invested != 0) {
            var possibleInvestments = [];
            var purchasedServers = this.ns.getPurchasedServers();
            invested = 0;
            for (var i = 0; i < purchasedServers.length; i++) {
                var server = purchasedServers[i];
                var serverRam = this.ns.getServerMaxRam(server);
                var upgradeCost = this.ns.getPurchasedServerUpgradeCost(server, serverRam * 2);
                possibleInvestments.push({
                    name: server,
                    type: "upgrade",
                    cost: upgradeCost,
                    ram: serverRam * 2,
                })
            }
            if (purchasedServers.length < maxPurchasedServers) {
                possibleInvestments.push({
                    name: this.utils.generateServerName(purchasedServers.length + 1, maxPurchasedServers),
                    type: "purchase",
                    cost: this.ns.getPurchasedServerCost(PURCHASE_SIZE),
                    ram: PURCHASE_SIZE
                })
            }
            possibleInvestments.sort((a, b) => {
                if (a.type == "purchase") {
                    return -1;
                }
                if (b.type == "purchase") {
                    return 1;
                }
                return a.cost - b.cost;
            });
            for (var i = 0; i < possibleInvestments.length; i++) {
                var serverName = possibleInvestments[i].name;
                var investmentType = possibleInvestments[i].type;
                var investmentCost = possibleInvestments[i].cost;
                var serverRam = possibleInvestments[i].ram;
                if (spent + investmentCost <= budget) {
                    if (investmentType == "upgrade") {
                        this.ns.upgradePurchasedServer(serverName, serverRam);
                        upgraded.add(serverName);
                    } else {
                        this.ns.purchaseServer(serverName, serverRam);
                        purchased.add(serverName);
                    }
                    spent += investmentCost;
                    invested += 1;
                }
            }
        }

        upgraded = Array.from(upgraded);
        purchased = Array.from(purchased);

        if (upgraded.length > 0) {
            this.print("Total of " + upgraded.length + " server(s) upgraded in this run");
        }
        if (purchased.length > 0) {
            this.print("Total of " + purchased.length + " server(s) purchased in this run");
        }

        // Returns value used by script
        return spent;
    }
}