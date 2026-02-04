// File: purchasedServers.js

// Default parameters
const PURCHASE_SIZE = 32;

export class PurchasedServers {
    /**
     * @param {NS} ns 
     * @param {Function} printMethod 
     */
    constructor(ns, printMethod) {
        this.ns = ns;
        this.print = printMethod;
    }

    /**
     * Generate new server name
     * @param {number} id 
     * @param {number} maxServers 
     * @returns {string}
     */
    generateServerName(id, maxServers) {
        maxServers = (maxServers).toString();
        id = (id).toString();
        if (id.length < maxServers.length) {
            let leadingZeros = maxServers.length - id.length;
            id = "0".repeat(leadingZeros) + id;
        }
        let serverName = "server-" + id;
        return serverName;
    }

    /**
     * Manage servers, purchasing and upgrading
     * @param {number} budget 
     * @returns {number}
     */
    managePurchasedServers(budget) {
        let spent = 0;

        let maxPurchasedServers = this.ns.getPurchasedServerLimit();

        let invested = Number.POSITIVE_INFINITY;
        let upgraded = new Set();
        let purchased = new Set();
        while (spent < budget && invested != 0) {
            let possibleInvestments = [];
            let purchasedServers = this.ns.getPurchasedServers();
            invested = 0;
            for (let i = 0; i < purchasedServers.length; i++) {
                let server = purchasedServers[i];
                let serverRam = this.ns.getServerMaxRam(server);
                let upgradeCost = this.ns.getPurchasedServerUpgradeCost(server, serverRam * 2);
                possibleInvestments.push({
                    name: server,
                    type: "upgrade",
                    cost: upgradeCost,
                    ram: serverRam * 2,
                })
            }
            if (purchasedServers.length < maxPurchasedServers) {
                possibleInvestments.push({
                    name: this.generateServerName(purchasedServers.length + 1, maxPurchasedServers),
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
            for (let i = 0; i < possibleInvestments.length; i++) {
                let serverName = possibleInvestments[i].name;
                let investmentType = possibleInvestments[i].type;
                let investmentCost = possibleInvestments[i].cost;
                let serverRam = possibleInvestments[i].ram;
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