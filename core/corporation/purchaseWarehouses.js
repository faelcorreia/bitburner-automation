import * as Config from "config/config"

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Checking warehouses...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.divisionName, cityName)) {
            ns.corporation.purchaseWarehouse(cmd.divisionName, cityName);
        }
    }
}