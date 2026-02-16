import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import * as Config from "config/config";

class CorporationManager {
    /**
     * @param {NS} ns 
     */
    constructor(ns) {
        this.ns = ns;
        this.corporation = this.#createCorporation();
        this.divisions = {}
        // Keep track of divisions creation
        for (let divisionType of ns.corporation.getConstants().industryNames) {
            this.divisions[divisionType] = {
                created: false,
                support: false,
                division: null
            }
        }
        this.exportRoutes = [
            { source: "Agriculture", target: "Fishing", material: "Plants" },
            { source: "Agriculture", target: "Healthcare", material: "Food" },
            { source: "Agriculture", target: "Real Estate", material: "Plants" },
            { source: "Agriculture", target: "Restaurant", material: "Food" },
            { source: "Agriculture", target: "Tobacco", material: "Plants" },
            { source: "Chemical", target: "Agriculture", material: "Chemicals" },
            { source: "Chemical", target: "Pharmaceutical", material: "Chemicals" },
            { source: "Computer Hardware", target: "Mining", material: "Hardware" },
            { source: "Computer Hardware", target: "Real Estate", material: "Hardware" },
            { source: "Computer Hardware", target: "Robotics", material: "Hardware" },
            { source: "Computer Hardware", target: "Software", material: "Hardware" },
            { source: "Computer Hardware", target: "Water Utilities", material: "Hardware" },
            { source: "Fishing", target: "Restaurant", material: "Food" },
            { source: "Mining", target: "Refinery", material: "Ore" },
            { source: "Pharmaceutical", target: "Healthcare", material: "Drugs" },
            { source: "Refinery", target: "Computer Hardware", material: "Metal" },
            { source: "Refinery", target: "Real Estate", material: "Metal" },
            { source: "Robotics", target: "Healthcare", material: "Robots" },
            { source: "Software", target: "Healthcare", material: "AI Cores" },
            { source: "Software", target: "Robotics", material: "AI Cores" },
            { source: "Spring Water", target: "Real Estate", material: "Water" },
            { source: "Water Utilities", target: "Agriculture", material: "Water" },
            { source: "Water Utilities", target: "Pharmaceutical", material: "Water" },
            { source: "Water Utilities", target: "Real Estate", material: "Water" },
            { source: "Water Utilities", target: "Restaurant", material: "Water" }
        ]
    }

    /**
     * Execute a script and waits for its ending
     * @param {string} scriptPath 
     * @param  {...any} args 
     */
    async #syncRun(scriptPath, ...args) {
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
    #createCorporation() {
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
     * @param {boolean} [support=true] 
     */
    async createDivision(divisionType, support = true) {
        await this.#syncRun(
            "core/corporation/division.js",
            "--divisionType", divisionType
        );
        let division = null;
        for (let divisionName of this.corporation.divisions) {
            let divisionTmp = this.ns.corporation.getDivision(divisionName);
            if (divisionTmp.type === divisionType) {
                division = divisionTmp;
            }
        }
        this.divisions[divisionType].division = division;
        this.divisions[divisionType].created = true;
        this.divisions[divisionType].support = support;
        await this.setExportRoutes();
    }

    /**
     * Manage division
     * @param {string} divisionName 
     * @param {string} divisionType 
     * @param {number} researchPoints 
     * @param {number} maxWarehouse
     */
    async manageDivision(divisionName, maxEmployees = 3, maxWarehouse = 2, supportDivision = true) {
        // Purchase warehouses
        await this.#syncRun(
            "core/corporation/warehouses.js",
            "--divisionName", divisionName,
            "--max", maxWarehouse
        );
        // Expand division to cities
        await this.#syncRun(
            "core/corporation/cities.js",
            "--divisionName", divisionName
        );

        let supportArg = "";
        if (supportDivision) {
            supportArg = "--support";
        }

        // Manage employees
        await this.#syncRun(
            "core/corporation/employees.js",
            "--divisionName", divisionName,
            "--max", maxEmployees,
            supportArg
        );
        // Manage boost materials
        await this.#syncRun(
            "core/corporation/boostMaterials.js",
            "--divisionName", divisionName
        );
        // Manage materials
        await this.#syncRun(
            "core/corporation/materials.js",
            "--divisionName", divisionName
        );
        // Manage products
        await this.#syncRun(
            "core/corporation/products.js",
            "--divisionName", divisionName
        )
        // Manage researches
        await this.#syncRun(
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
        await this.#syncRun(
            "core/corporation/exportMaterials.js",
            "--sourceDivisionName", sourceDivisionName,
            "--targetDivisionName", targetDivisionName,
            "--material", materialName
        );
    }

    /**
     * Set all export routes with created divisions
     */
    async setExportRoutes() {
        for (let exportRoute of this.exportRoutes) {
            if (this.divisions[exportRoute.source].created && this.divisions[exportRoute.target].created) {
                await this.setExportRoute(exportRoute.source, exportRoute.target, exportRoute.material);
            }
        }
    }

    /**
     * Manager all upgrades allowed
     * @param {string[]} upgrades 
     * @param {number} max 
     */
    async manageUpgrades(upgrades, max) {
        let args = [];
        for (let upgrade of upgrades) {
            args.push("--upgrade");
            args.push(upgrade);
        }
        await this.#syncRun(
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
        await this.#syncRun(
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

    // Focus on first division
    await corporationManager.createDivision("Agriculture", false);

    let maxEmployees = 4;
    let maxMainWarehouse = 4;
    let maxSupportWarehouse = 1;
    let upgrades = [];
    while (true) {
        let offer = ns.corporation.getInvestmentOffer();
        let round = offer.round;
        // Changes for round 2
        if (round >= 1) {
            upgrades = ["Smart Storage"];
        }
        if (round >= 2) {
            maxEmployees = 8;
            maxMainWarehouse = 20;
            maxSupportWarehouse = 5;
            upgrades = upgrades.concat(["Smart Factories"]);

            await corporationManager.createDivision("Chemical", true);
        }
        // Checks if round 3
        if (round >= 3) {
            maxMainWarehouse = 0; // Unlimited
            upgrades = upgrades.concat(["Nuoptimal Nootropic Injector Implants", "Speech Processor Implants", "Neural Accelerators", "FocusWires", "ABC SalesBots", "Project Insight"]);

            await corporationManager.createDivision("Tobacco", false);

            await corporationManager.manageUpgrades(["Wilson Analytics"], 0.1);
        }
        if (round >= 4) {
            maxSupportWarehouse = 0;
            let newDivisionsTypes = {
                "Water Utilities": true,
                "Mining": true,
                "Refinery": true,
                "Computer Hardware": false,
                "Software": false,
                "Pharmaceutical": false
            };

            for (let newDivisionType in newDivisionsTypes) {
                await corporationManager.createDivision(newDivisionType, newDivisionsTypes[newDivisionType]);
            }
        }
        if (round === 5) {
            let newDivisionsTypes = {
                "Healthcare": false,
                "Robotics": false,
                "Real Estate": false,
                "Restaurant": false,
                "Fishing": false,
                "Spring Water": false
            };

            for (let newDivisionType in newDivisionsTypes) {
                await corporationManager.createDivision(newDivisionType, newDivisionsTypes[newDivisionType]);
            }

            for (let divisionType in corporationManager.divisions) {
                corporationManager.divisions[divisionType].support = false;
            }

        }
        for (let divisionType in corporationManager.divisions) {
            if (!corporationManager.divisions[divisionType].created) {
                continue;
            }
            let support = corporationManager.divisions[divisionType].support;
            let division = corporationManager.divisions[divisionType].division;
            let maxWarehouse = maxMainWarehouse;
            if (support) {
                maxWarehouse = maxSupportWarehouse;
            } else {
                await corporationManager.hireAdverts(division.name);
            }
            await corporationManager.manageDivision(division.name, maxEmployees, maxWarehouse, support);
        }

        await corporationManager.manageUpgrades(upgrades, 0.01);

        await ns.sleep(2000);
    }
}