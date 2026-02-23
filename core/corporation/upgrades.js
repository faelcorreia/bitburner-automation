class UpgradesManager {
    /** 
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
    }

    /**
     * @param {string[]} upgrades 
     * @param {number} max 
     */
    manageUpgrades(upgrades, max) {
        let cost = 0;
        for (let upgrade of upgrades) {
            let budget = this.ns.corporation.getCorporation().funds * max;
            let cost = this.ns.corporation.getUpgradeLevelCost(upgrade);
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
    upgradesManager.manageUpgrades(cmd.upgrade, cmd.max);
}