/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["divisionType", null]
    ]);

    ns.print("Checking division...");
    let industryData = ns.corporation.getIndustryData(cmd.divisionType);
    let funds = ns.corporation.getCorporation().funds;
    if (industryData.startingCost >= funds) {
        ns.corporation.expandIndustry(cmd.divisionType, cmd.divisionName);
        ns.print("Division " + cmd.divisionName + " of type " + cmd.divisionType + " created");
    }
}