import { Division } from "core/corporation/division";

export class ProductsManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Make and sell products
     * @param {number} budget 
     * @param {string} cityName 
     */
    manageProducts(budget, cityName) {
        if (this.industryData.makesProducts) {
            let researching = false;
            if (this.division.products.length < this.division.maxProducts) {
                for (let productName of this.division.products) {
                    let product = ns.corporation.getProduct(this.division.name, cityName, productName);
                    if (product.developmentProgress < 100) {
                        researching = true;
                    } else {
                        ns.corporation.sellProduct(division.name, cityName, productName, "MAX", "MP", true);
                    }
                }
                if (!researching) {
                    ns.corporation.makeProduct(division.name, cityName, division.type + " v" + (division.products.length + 1), budget / 2, budget / 2);
                }
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing products...");
    let budget = ns.corporation.getCorporation().funds * 0.1;
    let productsManager = new ProductsManager(ns, cmd.divisionName);
    let division = productsManager.division;
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!productsManager.inCity(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(division.name, cityName)) {
            continue;
        }
        productsManager.manageProducts(budget, cityName);
    }
}