/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["upgrade", []],
        ["max", 0]
    ]);

    ns.print("Checking upgrades...");
    let corporation = ns.corporation.getCorporation();
    for (let upgrade of cmd.upgrade) {
        let cost = ns.corporation.getUpgradeLevelCost(upgrade);
        if (cost < corporation.funds) {
            let level = ns.corporation.getUpgradeLevel(upgrade);
            if (level < cmd.max) {
                ns.corporation.levelUpgrade(upgrade);
                ns.print("Upgraded " + upgrade + " to level " + level + 1);
            }
        }
    }
}