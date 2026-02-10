import * as Config from "config/config"

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["max", 0]
    ]);

    ns.print("Checking warehouses...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.divisionName, cityName)) {
            continue;
        }
        let funds = ns.corporation.getCorporation().funds;
        let cost = ns.corporation.getUpgradeWarehouseCost(cmd.divisionName, cityName);
        let warehouse = ns.corporation.getWarehouse(cmd.divisionName, cityName);
        if (warehouse.sizeUsed / warehouse.size > Config.WAREHOUSE_OCCUPATION && cost < funds) {
            if (ns.corporation.getWarehouse(cmd.divisionName, cityName).level < cmd.max) {
                ns.corporation.upgradeWarehouse(cmd.divisionName, cityName);
                ns.print("Upgraded warehouses in " + cityName);
            }
        }
    }
}