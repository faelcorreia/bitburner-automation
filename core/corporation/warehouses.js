import { Division } from "core/corporation/division";

class WarehousesManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Purchase warehouse
     * @param {string} cityName 
     * @returns {boolean}
     */
    purchaseWarehouse(cityName) {
        if (!this.ns.corporation.hasWarehouse(this.division.name, cityName)) {
            this.ns.corporation.purchaseWarehouse(this.division.name, cityName);
        }
        return this.ns.corporation.hasWarehouse(this.division.name, cityName);
    }

    /**
     * Upgrades warehouse
     * @param {string} cityName 
     * @param {number} max 
     */
    upgradeWarehouse(cityName, max) {
        let funds = this.ns.corporation.getCorporation().funds;
        let cost = this.ns.corporation.getUpgradeWarehouseCost(this.division.name, cityName);
        let warehouse = this.ns.corporation.getWarehouse(this.division.name, cityName);
        if ((max > 0 && warehouse.level < max) || (max <= 0 && cost < funds * 0.005)) {
            this.ns.corporation.upgradeWarehouse(this.division.name, cityName);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["max", 0]
    ]);

    ns.print("Checking warehouses...");
    let warehousesManager = new WarehousesManager(ns, cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!warehousesManager.inCity(cityName)) {
            continue;
        }
        let hasWarehouse = warehousesManager.purchaseWarehouse(cityName);
        if (hasWarehouse) {
            warehousesManager.upgradeWarehouse(cityName, cmd.max);
        }
    }
}