import { Division } from "core/corporation/division";
import * as Config from "config/config";

export class BoostMaterialsManager extends Division {
    /**
     * @param {NS} ns
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Returns data like coefficient and stored of each boost material
     * @param {string} cityName 
     * @returns {any[]}
     */
    getBoostMaterialsData(cityName) {
        let boostMaterialsData = [];
        if (this.industryData.aiCoreFactor) {
            boostMaterialsData.push({
                name: "AI Cores",
                coefficient: this.industryData.aiCoreFactor
            });
        }
        if (this.industryData.hardwareFactor) {
            boostMaterialsData.push({
                name: "Hardware",
                coefficient: this.industryData.hardwareFactor
            });
        }
        if (this.industryData.realEstateFactor) {
            boostMaterialsData.push({
                name: "Real Estate",
                coefficient: this.industryData.realEstateFactor
            });
        }
        if (this.industryData.robotFactor) {
            boostMaterialsData.push({
                name: "Robots",
                coefficient: this.industryData.robotFactor
            });
        }
        for (let material of boostMaterialsData) {
            material.size = this.ns.corporation.getMaterialData(material.name).size
            material.stored = this.ns.corporation.getMaterial(this.division.name, cityName, material.name).stored;
        }
        let boostStorage = this.#getBoostStorage(cityName);
        let boostMaterialAmount = this.#getBestAmount(boostMaterialsData, boostStorage);
        for (let material of boostMaterialsData) {
            material.amount = boostMaterialAmount[material.name];
        }
        return boostMaterialsData;
    }

    /**
     * Get the best amount of boost materials to store
     * https://github.com/bitburner-official/bitburner-src/blob/stable/src/Documentation/doc/advanced/corporation/boost-material.md 
     * @param {any[]} boostMaterialsData 
     * @param {number} boostStorage
     * @returns {any}
     */
    #getBestAmount(boostMaterialsData, boostStorage) {
        if (boostMaterialsData.length === 0) return {};
        const totalC = boostMaterialsData.reduce((a, b) => a + b.coefficient, 0);
        const totalS = boostMaterialsData.reduce((a, b) => a + b.size, 0);
        let results = [];
        let hasNegative = false;

        for (let material of boostMaterialsData) {
            const otherC = totalC - material.coefficient;
            const otherS = totalS - material.size;

            const numerator = boostStorage - 500 * ((material.size / material.coefficient) * otherC - otherS);

            const denominator = totalC / material.coefficient;

            const amount = (numerator / denominator) / material.size;


            if (amount < 0) {
                hasNegative = true;
            }

            results.push({ name: material.name, amount: amount, data: material });
        }

        // Check if negative result
        if (hasNegative) {
            // Filter only positive results
            const filteredMaterials = results
                .filter(res => res.amount > 0)
                .map(res => res.data);

            // Negative amount defined as 0
            const finalResults = {};
            results.forEach(res => {
                if (res.amount <= 0) finalResults[res.name] = 0;
            });

            // Recursion with remaining elements
            const subResults = this.#getBestAmount(filteredMaterials, boostStorage);
            return Object.assign(finalResults, subResults);
        }

        // Return everything if all are positive
        const finalMap = {};
        results.forEach(res => {
            finalMap[res.name] = Math.floor(res.amount);
        });
        return finalMap;
    }

    /**
     * Get the maximum storage to store boost materials
     * @param {string} cityName 
     * @returns {number}
     */
    #getBoostStorage(cityName) {
        // Storage for products or materials produced
        let totalSpaceProduced = 0;
        let producedQuantity = 0;
        let congestion = false;
        if (this.industryData.makesProducts) {
            for (let productName of this.division.products) {
                let product = this.ns.corporation.getProduct(this.division.name, cityName, productName);
                if (product.developmentProgress === 100) {
                    let maxProducts = Math.max(product.stored, product.productionAmount);
                    totalSpaceProduced += maxProducts * product.size;
                    producedQuantity += maxProducts;
                    if (maxProducts === 0) {
                        congestion = true;
                    }
                }
            }
        }
        if (this.industryData.makesMaterials) {
            for (let materialName of this.industryData.producedMaterials) {
                let material = this.ns.corporation.getMaterial(this.division.name, cityName, materialName);
                let materialData = this.ns.corporation.getMaterialData(materialName);
                let maxMaterials = Math.max(material.stored, material.productionAmount);
                totalSpaceProduced += maxMaterials * materialData.size;
                producedQuantity += maxMaterials;
                if (maxMaterials === 0) {
                    congestion = true;
                }
            }
        }
        // Storage for required materials
        let totalSpaceRequired = 0;
        for (let materialName in this.industryData.requiredMaterials) {
            let materialData = this.ns.corporation.getMaterialData(materialName);
            let materialsNecessary = this.industryData.requiredMaterials[materialName] * materialData.size * producedQuantity;
            let materialsStored = this.ns.corporation.getMaterial(this.division.name, cityName, materialName).stored;
            let maxRequired = Math.max(materialsNecessary, materialsStored);
            totalSpaceRequired += maxRequired;
        }
        let warehouse = this.ns.corporation.getWarehouse(this.division.name, cityName);
        let separatedSpace = Math.max((totalSpaceProduced + totalSpaceRequired) * 1.2, warehouse.size * 0.2);
        return warehouse.size - separatedSpace;
    }

    /**
     * Buy or sells boost materials based on the budget
     * @param {number} budget 
     * @param {string} cityName 
     */
    manageBoostMaterials(budget, cityName) {
        let boostMaterialsData = this.getBoostMaterialsData(cityName);
        let totalAmount = 0;
        for (let material of boostMaterialsData) {
            totalAmount += material.amount;
        }
        for (let material of boostMaterialsData) {
            let materialData = this.ns.corporation.getMaterialData(material.name);
            let stored = material.stored;
            let materialBudget = (material.amount / totalAmount) * budget;
            let buyAmount = materialBudget / materialData.baseCost;
            if (stored < material.amount) {
                this.ns.corporation.buyMaterial(this.division.name, cityName, material.name, buyAmount);
                this.ns.corporation.sellMaterial(this.division.name, cityName, material.name, 0, 0);
            } else if (!(material.name in this.industryData.requiredMaterials) && stored > material.amount * 1.1) {
                let sell = stored;
                if (material.amount > 0) {
                    sell = (stored / material.amount) / 10;
                }
                this.ns.corporation.buyMaterial(this.division.name, cityName, material.name, 0);
                this.ns.corporation.sellMaterial(this.division.name, cityName, material.name, sell, "MP");
            } else {
                this.ns.corporation.buyMaterial(this.division.name, cityName, material.name, 0);
                this.ns.corporation.sellMaterial(this.division.name, cityName, material.name, 0, 0);
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing boost materials...");
    let boostMaterialsManager = new BoostMaterialsManager(ns, cmd.divisionName);

    let corporation = ns.corporation.getCorporation();
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!boostMaterialsManager.inCity(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.divisionName, cityName)) {
            continue;
        }
        // 50% of revenue per second (for all cities and divisions)
        let budget = (corporation.revenue * 0.5) / (6 * corporation.divisions.length);
        boostMaterialsManager.manageBoostMaterials(budget, cityName);
    }
}