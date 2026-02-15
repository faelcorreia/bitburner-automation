class UpgradesManager {
    /** 
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
    }

    /**
     * @param {string[]} upgrades 
     * @param {number} budget 
     */
    manageUpgrades(upgrades, budget) {
        let cost = 0;
        for (let upgrade of upgrades) {
            cost = this.ns.corporation.getUpgradeLevelCost(upgrade);
            while (cost < budget) {
                budget -= cost;
                this.ns.corporation.levelUpgrade(upgrade);
                cost = this.ns.corporation.getUpgradeLevelCost(upgrade);
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["upgrade", []],
        ["max", 0]
    ]);

    ns.print("Managing upgrades...");
    let upgradesManager = new UpgradesManager(ns);
    let budget = ns.corporation.getCorporation().funds * cmd.max;
    upgradesManager.manageUpgrades(cmd.upgrade, budget);
}