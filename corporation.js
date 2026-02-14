import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import * as Config from "config/config";

class CorporationManager {
    /**
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
        this.corporation = this.__createCorporation();
    }

    /**
     * Execute a script and waits for its ending
     * @param {string} scriptPath 
     * @param  {...any} args 
     */
    async __syncRun(scriptPath, ...args) {
        let pid = this.ns.run(scriptPath, 1, ...args);
        if (pid > 0) {
            while (this.ns.isRunning(pid, "home")) {
                await this.ns.sleep(100);
            }
        }
    }

    /**
     * Create a corporation, if it is not created
     * @returns {any}
     */
    __createCorporation() {
        if (this.ns.corporation.canCreateCorporation()) {
            let selfFund = false;
            if (this.ns.getPlayer().money >= Config.CORPORATION_COST) {
                selfFund = true;
            }
            this.ns.corporation.createCorporation(Config.CORPORATION_PREFIX + " Inc.", selfFund);
        }
        return this.ns.corporation.getCorporation();
    }

    /**
     * Create division
     * @param {string} divisionType
     */
    async createDivision(divisionType) {
        await this.__syncRun(
            "core/corporation/createDivision.js",
            "--divisionType", divisionType
        );
        let division = null;
        for (let divisionName of this.corporation.divisions) {
            let divisionTmp = this.ns.corporation.getDivision(divisionName);
            if (divisionTmp.type === divisionType) {
                division = divisionTmp;
            }
        }
        return division;
    }

    /**
     * Manage division
     * @param {string} divisionName 
     * @param {string} divisionType 
     * @param {number} researchPoints 
     * @param {number} maxWarehouse
     */
    async manageDivision(divisionName, researchPoints = 0, maxWarehouse = 2, supportDivision = true) {
        let division = this.ns.corporation.getDivision(divisionName);
        // Purchase warehouses
        await this.__syncRun(
            "core/corporation/warehouses.js",
            "--divisionName", divisionName,
            "--max", maxWarehouse
        );
        // Expand division to cities
        await this.__syncRun(
            "core/corporation/expandCities.js",
            "--divisionName", divisionName
        );
        let supportArg = "";
        if (supportDivision) {
            supportArg = "--support";
        }
        if (division.researchPoints < researchPoints) {
            // Set research mode
            await this.__syncRun(
                "core/corporation/employees.js",
                "--divisionName", divisionName,
                supportArg
            );
        } else {
            // Set production mode
            await this.__syncRun(
                "core/corporation/employees.js",
                "--divisionName", divisionName,
                "--mode", Config.CORPORATION_MODES.PRODUCTION,
                supportArg
            );
        }
        // Manage boost materials
        await this.__syncRun(
            "core/corporation/boostMaterials.js",
            "--divisionName", divisionName,
            "--mode", Config.CORPORATION_MODES.RESEARCH
        );
        // Manage materials
        await this.__syncRun(
            "core/corporation/materials.js",
            "--divisionName", divisionName
        );
        // Manage products
        await this.__syncRun(
            "core/corporation/products.js",
            "--divisionName", divisionName
        )
        // Manage researches
        await this.__syncRun(
            "core/corporation/researches.js",
            "--divisionName", divisionName
        )
    }

    /**
     * Set a export route
     * @param {string} sourceDivisionName 
     * @param {string} targetDivisionName 
     * @param {string} materialName 
     */
    async setExportRoute(sourceDivisionName, targetDivisionName, materialName) {
        await this.__syncRun(
            "core/corporation/exportMaterials.js",
            "--sourceDivisionName", sourceDivisionName,
            "--targetDivisionName", targetDivisionName,
            "--material", materialName
        );
    }

    async manageUpgrades(upgrades, max) {
        let args = [];
        for (let upgrade of upgrades) {
            args.push("--upgrade");
            args.push(upgrade);
        }
        await this.__syncRun(
            "core/corporation/upgrades.js",
            "--max", max,
            ...args
        );
    }

    /**
     * Hire Adverts
     * @param {string} divisionName 
     */
    async hireAdverts(divisionName) {
        await this.__syncRun(
            "core/corporation/adVerts.js",
            "--divisionName", divisionName
        );
    }
}

/** @param {NS} ns  */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "CORP"));
    let utils = new Utils(ns);
    utils.killOthers();

    // Create CORP
    let corporationManager = new CorporationManager(ns);

    let divisions = {

    }
    // Keep track of divisions creation
    for (let divisionType of ns.corporation.getConstants().industryNames) {
        divisions[divisionType] = {
            created: false,
            support: false,
            division: null
        }
    }

    // Focus on first division
    divisions.Agriculture.division = await corporationManager.createDivision("Agriculture");
    divisions.Agriculture.created = true;
    divisions.Agriculture.support = false;

    let maxEmployees = 4;
    let maxAdverts = 3;
    let maxMainWarehouse = 4;
    let maxSupportWarehouse = 0;
    let maxMainResearchPoints = 55;
    let maxSupportResearchPoints = 0;
    let upgrades = [];
    let profitMode = false;
    while (true) {
        let offer = ns.corporation.getInvestmentOffer();
        let round = offer.round;
        // Changes for round 2
        if (round >= 1) {
            upgrades = ["Smart Storage"];
        }
        if (round >= 2) {
            maxEmployees = 8;
            maxAdverts = 8;
            maxMainWarehouse = 20;
            maxMainResearchPoints = 700;
            maxSupportWarehouse = 5;
            maxSupportResearchPoints = 390;
            upgrades.concat(["Smart Factories"]);

            divisions.Chemical.division = await corporationManager.createDivision("Chemical");
            divisions.Chemical.created = true;
            divisions.Chemical.support = true;

            await corporationManager.setExportRoute(divisions.Chemical.division.name, divisions.Agriculture.division.name, "Chemicals");
        }
        // Checks if round 3
        if (round >= 3) {
            maxAdverts = 10;
            maxMainWarehouse = 0; // Unlimited
            maxMainResearchPoints = Number.POSITIVE_INFINITY;
            maxSupportResearchPoints = Number.POSITIVE_INFINITY;
            upgrades.concat(["Nuoptimal Nootropic Injector Implants", "Speech Processor Implants", "Neural Accelerators", "FocusWires", "ABC SalesBots", "Project Insight"]);

            divisions.Tobacco.division = await corporationManager.createDivision("Tobacco");
            divisions.Tobacco.created = true;
            divisions.Tobacco.support = false;

            await corporationManager.setExportRoute(divisions.Agriculture.division.name, divisions.Tobacco.division.name, "Plants");
            await corporationManager.manageUpgrades(["Wilson Analytics"], 0.1);
        }
        if (round >= 4) {
            //maxMainResearchPoints = Number.NEGATIVE_INFINITY;
            //maxSupportResearchPoints = Number.NEGATIVE_INFINITY;
            maxSupportWarehouse = 0;
            let newDivisions = {
                "Water Utilities": true,
                "Mining": true,
                "Refinery": true,
                "Computer Hardware": false,
                "Software": false,
                "Pharmaceutical": false
            };

            for (let newDivision in newDivisions) {
                divisions[newDivision].division = await corporationManager.createDivision(newDivision);
                divisions[newDivision].created = true;
                divisions[newDivision].support = newDivisions[newDivision];
            }

            await corporationManager.setExportRoute(divisions["Water Utilities"].division.name, divisions.Agriculture.division.name, "Water");
            await corporationManager.setExportRoute(divisions["Water Utilities"].division.name, divisions["Pharmaceutical"].division.name, "Water");
            await corporationManager.setExportRoute(divisions["Chemical"].division.name, divisions["Pharmaceutical"].division.name, "Chemicals");
            await corporationManager.setExportRoute(divisions["Mining"].division.name, divisions["Refinery"].division.name, "Ore");
            await corporationManager.setExportRoute(divisions["Refinery"].division.name, divisions["Computer Hardware"].division.name, "Metal");
            await corporationManager.setExportRoute(divisions["Computer Hardware"].division.name, divisions["Mining"].division.name, "Hardware");
            await corporationManager.setExportRoute(divisions["Computer Hardware"].division.name, divisions["Software"].division.name, "Hardware");

        }
        for (let divisionType in divisions) {
            if (!divisions[divisionType].created) {
                continue;
            }
            let support = divisions[divisionType].support;
            let division = divisions[divisionType].division;
            let maxResearchPoints = maxMainResearchPoints;
            let maxWarehouse = maxMainWarehouse;
            if (support) {
                maxResearchPoints = maxSupportResearchPoints;
                maxWarehouse = maxSupportWarehouse;
            } else {
                await corporationManager.hireAdverts(division.name);
            }
            if (profitMode) {
                maxResearchPoints = 0;
            }
            await corporationManager.manageDivision(division.name, maxResearchPoints, maxWarehouse, support);
        }

        await corporationManager.manageUpgrades(upgrades, 0.01);

        await ns.sleep(2000);
    }
}