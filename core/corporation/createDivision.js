import * as Config from "config/config"

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionType", null]
    ]);

    ns.print("Creating division...");
    let funds = ns.corporation.getCorporation().funds;
    for (let divisionName of ns.corporation.getCorporation().divisions) {
        let division = ns.corporation.getDivision(divisionName);
        if (division.type === cmd.divisionType) {
            ns.exit();
        }
    }
    let divisionName = Config.CORPORATION_PREFIX + " " + cmd.divisionType;
    let industryData = ns.corporation.getIndustryData(cmd.divisionType);
    if (industryData.startingCost < funds) {
        ns.corporation.expandIndustry(cmd.divisionType, divisionName);
    }
}