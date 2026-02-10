/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Checking employees number...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        let office = ns.corporation.getOffice(cmd.divisionName, cityName);
        if (office.numEmployees < office.size) {
            for (let i = 0; i < office.size - office.numEmployees; i++) {
                ns.corporation.hireEmployee(cmd.divisionName, cityName);
                ns.print("Employee hired in " + cityName);
            }
        }
    }
}