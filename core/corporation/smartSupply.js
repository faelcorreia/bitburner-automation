import { Division } from "core/corporation/division";
import { Utils } from "lib/utils";

class SmartSupply extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Get potential sales volume of one material or product
     * @param {string} cityName 
     * @param {string} itemName 
     * @param {boolean} isProduct 
     * @returns {number}
     */
    #getPotentialSalesVolume(cityName, itemName, isProduct) {
        let itemMult = 0;
        let demand = 0;
        let competition = 0;
        if (isProduct) {
            let product = this.ns.corporation.getProduct(this.division.name, cityName, itemName);
            demand = product.demand;
            competition = product.competition;
            itemMult = 0.5 * (product.rating) ** 0.65;

        } else {
            let material = this.ns.corporation.getMaterial(this.division.name, cityName, itemName);
            demand = material.demand;
            competition = material.competition;
            itemMult = material.quality + 0.001;
        }
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        let businessProd = 1 + office.employeeProductionByJob.Business;
        let businessFactor = (businessProd ** 0.26) + (businessProd * 0.0001);
        let awarenessFactor = (this.division.awareness + 1) ** this.industryData.advertisingFactor;
        let popularityFactor = (this.division.popularity + 1) ** this.industryData.advertisingFactor;
        let ratioFactor = this.division.awareness !== 0 ? Math.max(0.01, ((this.division.popularity + 0.001) / this.division.awareness)) : 0.01;
        let advertFactor = (awarenessFactor * popularityFactor * ratioFactor) ** 0.85;
        let marketFactor = Math.max(0.1, demand * (100 - competition) * 0.01);
        let salesBotsBonus = 1 + (this.ns.corporation.getUpgradeLevel("ABC SalesBots") * 0.01);
        let potentialSalesVolume = itemMult * businessFactor * advertFactor * marketFactor * salesBotsBonus;
        return potentialSalesVolume;
    }

    /**
     * Get raw production
     * @param {string} cityName
     * @param {boolean} isProduct  
     */
    #getRawProduction(cityName, isProduct) {
        // Office multiplier
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        let operationsProd = office.employeeProductionByJob.Operations;
        let engineerProd = office.employeeProductionByJob.Engineer;
        let managementProd = office.employeeProductionByJob.Management;
        let totalEmployeesProd = operationsProd + engineerProd + managementProd;
        let managementFactor = 1 + (managementProd / (1.2 * totalEmployeesProd));
        let employeeProductionMult = ((operationsProd ** 0.4) + (engineerProd ** 0.3)) * managementFactor;
        let balancingMult = 0.05;
        let officeMult = 0;
        if (isProduct) {
            officeMult = 0.5 * balancingMult * employeeProductionMult;
        } else {
            officeMult = balancingMult * employeeProductionMult;
        }

        // Production multiplier
        let productionMult = this.division.productionMult;

        // Upgrade multiplier               
        let smartFactoriesMult = 1 + (this.ns.corporation.getUpgradeLevel("Smart Factories") * 0.03);

        // Research multiplier
        let researchMult = 1;
        if (this.ns.corporation.hasResearched(this.division.name, "Drones - Assembly"))
            researchMult += 0.2;
        if (this.ns.corporation.hasResearched(this.division.name, "Self-Correcting Assemblers"))
            researchMult += 0.1;
        if (isProduct) {
            if (this.ns.corporation.hasResearched(this.division.name, "uPgrade: Fulcrum"))
                researchMult += 0.05;
        }

        let mult = officeMult * productionMult * smartFactoriesMult * researchMult;
        return mult;
    }

    /**
     * 
     * @param {boolean} useAutoSmartSupply 
     */
    setAutoSmartSupply(useAutoSmartSupply) {
        for (let i in this.ns.enums.CityName) {
            let cityName = this.ns.enums.CityName[i];
            if (useAutoSmartSupply) {
                this.ns.corporation.setSmartSupply(this.division.name, cityName, true);
                for (let materialName of this.ns.corporation.getConstants().materialNames) {
                    if (this.industryData.requiredMaterials[materialName] > 0)
                        this.ns.corporation.setSmartSupplyOption(this.division.name, cityName, materialName, "leftovers");
                }
                continue;
            }

            if (this.ns.corporation.hasUnlock("Market Research - Demand") &&
                this.ns.corporation.hasUnlock("Market Data - Competition")) {
                let rawProduction = this.#getRawProduction(cityName, true);
                let totalProdSize = 0;
                let count = 0;
                if (this.industryData.makesProducts) {
                    for (let productName of this.division.products) {
                        let product = this.ns.corporation.getProduct(this.division.name, cityName, productName);
                        if (product.developmentProgress >= 100) {
                            totalProdSize += product.size * rawProduction;
                            count += 1;
                        }
                    }
                }
                if (this.industryData.makesMaterials) {
                    for (let materialName of this.industryData.producedMaterials) {
                        let materialData = this.ns.corporation.getMaterialData(materialName);
                        totalProdSize += materialData.size * rawProduction;
                        count += 1;
                    }
                }

                let warehouse = this.ns.corporation.getWarehouse(this.division.name, cityName);
                let totalReqSize = 0;
                for (let materialName of this.ns.corporation.getConstants().materialNames) {
                    let coefficient = this.industryData.requiredMaterials[materialName];
                    if (coefficient) {
                        totalReqSize += coefficient * rawProduction * count;
                    }
                }

                if (totalReqSize + totalProdSize > warehouse.size) {
                    this.ns.corporation.setSmartSupply(this.division.name, cityName, false);
                    let reqSpaceRatio = totalReqSize / totalProdSize;
                    let reqSpace = warehouse.size * reqSpaceRatio;
                    for (let materialName of this.ns.corporation.getConstants().materialNames) {
                        let coefficient = this.industryData.requiredMaterials[materialName];
                        if (coefficient) {
                            let materialData = this.ns.corporation.getMaterialData(materialName);
                            let material = this.ns.corporation.getMaterial(this.division.name, cityName, materialName);
                            let amount = (reqSpace * coefficient) / materialData.size;
                            if (amount - material.stored > 0) {
                                try {
                                    this.ns.corporation.bulkPurchase(this.division.name, cityName, materialName, amount - material.stored);
                                }
                                catch (e) {
                                    this.ns.tprint(`Error on bulk purchase ${this.division.name}`);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let utils = new Utils(ns);
    utils.killOthers();
    let cmd = ns.flags([
        ["auto", true]
    ]);
    while (true) {
        let phase = null;
        while (phase != "START") {
            phase = await ns.corporation.nextUpdate();
        }
        for (let divisionName of ns.corporation.getCorporation().divisions) {
            let smartSupply = new SmartSupply(ns, divisionName);
            smartSupply.setAutoSmartSupply(cmd.auto);
        }
        if (cmd.auto) {
            break;
        }
    }
}