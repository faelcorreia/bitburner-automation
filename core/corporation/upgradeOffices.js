/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["size", 0]
    ]);

    ns.print("Checking offices...");
    let division = ns.corporation.getDivision(cmd.divisionName);
    let corporation = ns.corporation.getCorporation();
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!division.cities.includes(cityName)) {
            continue;
        }
        // Upgrade office to size
        let office = ns.corporation.getOffice(cmd.divisionName, cityName);
        let budget = (corporation.funds * 0.1) / corporation.divisions.length * 6;
        // Calculate upgrade cost
        let upgradeCost = ns.corporation.getConstants().officeSizeUpgradeCostBase * ((1.09 ** (office.size + 1 / 3) - 1.09 ** (office.size / 3)) / 0.09);
        if (office.size < cmd.size) {
            ns.corporation.upgradeOfficeSize(cmd.divisionName, cityName, cmd.size - office.size);
            ns.print("Upgraded office in " + cityName);
        }
    }
}