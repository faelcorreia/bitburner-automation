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
    tryPurchaseWarehouse(cityName) {
        if (!this.ns.corporation.hasWarehouse(this.division.name, cityName)) {
            this.ns.corporation.purchaseWarehouse(this.division.name, cityName);
        }
        return this.ns.corporation.hasWarehouse(this.division.name, cityName);
    }

    /**
     * Get max warehouse allowed to even all cities
     * @param {number} max 
     * @returns {number}
     */
    getMax(max) {
        for (let i in this.ns.enums.CityName) {
            let cityName = this.ns.enums.CityName[i];
            if (!this.inCity(cityName)) {
                continue;
            }
            if (this.ns.corporation.hasWarehouse(this.division.name, cityName)) {
                let warehouse = this.ns.corporation.getWarehouse(this.division.name, cityName);
                if (warehouse.level + 1 < max) {
                    max = warehouse.level + 1;
                }
            } else {
                // Forbid upgrade as we need to purchase all warehouse first
                max = -1;
                break;
            }
        }
        return max;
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
        if (max > 0) {
            if (warehouse.level < max) {
                this.ns.corporation.upgradeWarehouse(this.division.name, cityName);
            }
        } else {
            let budget = (funds * 0.1) / (this.ns.corporation.getCorporation().divisions.length * 6);
            let cost = this.ns.corporation.getUpgradeWarehouseCost(this.division.name, cityName);
            while (cost < budget) {
                this.ns.corporation.upgradeWarehouse(this.division.name, cityName);
                budget -= cost;
                cost = this.ns.corporation.getUpgradeWarehouseCost(this.division.name, cityName);
            }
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
    let max = warehousesManager.getMax(cmd.max);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!warehousesManager.inCity(cityName)) {
            continue;
        }
        let hasWarehouse = warehousesManager.tryPurchaseWarehouse(cityName);
        if (max > -1 && hasWarehouse) {
            warehousesManager.upgradeWarehouse(cityName, max);
        }
    }
}