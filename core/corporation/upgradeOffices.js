/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["size", 0]
    ]);

    ns.print("Checking offices...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        // Upgrade office to size
        let office = ns.corporation.getOffice(cmd.divisionName, cityName);
        if (office.size < cmd.size) {
            ns.corporation.upgradeOfficeSize(cmd.divisionName, cityName, cmd.size - office.size);
            ns.print("Upgraded office in " + cityName);
        }
    }
}