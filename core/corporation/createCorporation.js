import * as Config from "config/config";

/** @param {NS} ns */
export async function main(ns) {
    ns.print("Checking corporation...")
    if (ns.corporation.canCreateCorporation()) {
        let selfFund = false;
        if (ns.getPlayer().money >= Config.CORPORATION_COST) {
            selfFund = true;
        }
        if (ns.corporation.createCorporation(Config.CORPORATION_NAME, true)) {
            ns.print(Config.CORPORATION_NAME + " corporation created");
        }
    }
}