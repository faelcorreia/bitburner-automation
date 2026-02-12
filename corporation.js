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
            division = this.ns.corporation.getDivision(divisionName);
            if (division.type === divisionType) {
                return Promise.resolve(division)
            }
        }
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
            "core/corporation/purchaseWarehouses.js",
            "--divisionName", divisionName
        );
        // Upgrade warehouses
        await this.__syncRun(
            "core/corporation/upgradeWarehouses.js",
            "--divisionName", divisionName,
            "--max", maxWarehouse
        );
        // Expand division to cities
        await this.__syncRun(
            "core/corporation/expandCities.js",
            "--divisionName", divisionName
        );
        // Hire remaining employees
        await this.__syncRun(
            "core/corporation/hireEmployees.js",
            "--divisionName", divisionName
        );
        if (division.researchPoints < researchPoints) {
            // Set research mode
            await this.__syncRun(
                "core/corporation/employees.js",
                "--divisionName", divisionName,
                "--mode", Config.CORPORATION_MODES.RESEARCH
            );
        } else {
            // Set production mode
            await this.__syncRun(
                "core/corporation/employees.js",
                "--divisionName", divisionName,
                "--mode", Config.CORPORATION_MODES.PRODUCTION,
                "--support", supportDivision
            );
        }
        // Manage boost materials
        await this.__syncRun(
            "core/corporation/boostMaterials.js",
            "--divisionName", divisionName
        );
        // Manage products
        await this.__syncRun(
            "core/corporation/products.js",
            "--divisionName", divisionName
        )
        // Set materials to optimum price
        await this.__syncRun(
            "core/corporation/materials.js",
            "--divisionName", divisionName
        );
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
     * @param {*} divisionName 
     * @param {*} max 
     */
    async hireAdverts(divisionName, max) {
        await this.__syncRun(
            "core/corporation/hireAdVerts.js",
            "--divisionName", divisionName,
            "--max", max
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

    // Focus on first division
    let agroDivision = await corporationManager.createDivision("Agriculture");

    let round = 1;
    let maxEmployees = 4;
    let maxAdverts = 3;
    let maxWarehouse = 4;
    let maxResearchPoints = 55;
    while (true) {
        // Checks if round 2
        if (ns.corporation.hasUnlock("Export")) {
            round = 2;
            maxEmployees = 8;
            maxAdverts = 8;
            maxWarehouse = 20;
            maxResearchPoints = 700;
            let maxSupportWarehouse = 5;
            let maxSupportResearchPoints = 390;
            let maxSupportEmployees = 3;
            // Manage chemical division
            let chemicalDivision = await corporationManager.createDivision("Chemical");
            await corporationManager.manageDivision(chemicalDivision.name, "Chemical", maxSupportEmployees, maxSupportResearchPoints, maxSupportWarehouse, true);

            // Export to agro
            await corporationManager.setExportRoute(chemicalDivision.name, agroDivision.name, "Chemicals");
        }
        // Checks if round 3
        if (ns.corporation.getUpgradeLevel("Wilson Analytics") > 0) {
            maxAdverts = 10;
            maxWarehouse = 40;
            // Manage Tobacco
            let tobaccoDivision = await corporationManager.createDivision("Tobacco");
            await corporationManager.manageDivision(tobaccoDivision.name, "Tobacco", maxEmployees, maxResearchPoints, maxWarehouse, false);

            // Export plants from Agro to Tobacco
            await corporationManager.setExportRoute(agroDivision.name, tobaccoDivision.name, "Plants");

            // Buy upgrades
            await corporationManager.manageUpgrades(["Wilson Analytics"], 0.1);

            for (let divisionName of ns.corporation.getCorporation().divisions) {
                // Hiring AdVerts
                await corporationManager.hireAdverts(divisionName, maxAdverts);
            }
        }
        // Manage Agriculture
        await corporationManager.manageDivision(agroDivision.name, "Agriculture", maxEmployees, maxResearchPoints, maxWarehouse, false);

        if (round == 1) {
            await corporationManager.manageUpgrades(["Smart Storage"], 0.01);
        } else if (round == 2) {
            // Buy upgrades
            await corporationManager.manageUpgrades(["Smart Storage", "Smart Factories"], 0.01);
        }
        // Hiring AdVerts
        await corporationManager.hireAdverts(agroDivision.name, maxAdverts);

        await ns.sleep(2000);
    }
}