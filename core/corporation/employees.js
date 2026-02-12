import { Division } from "core/corporation/division";
import * as Config from "config/config";

class EmployeesManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Hire remaining employees
     * @param {string} cityName 
     */
    hireEmployees(cityName) {
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        for (let i = 0; i < office.size - office.numEmployees; i++) {
            this.ns.corporation.hireEmployee(this.division.name, cityName);
        }
    }

    /**
     * Remove all employees from all positions
     * @param {string} cityName 
     */
    removeAssignedEmployees(cityName) {
        for (let job of this.ns.corporation.getConstants().employeePositions) {
            this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, job, 0);
        }
    }

    /**
     * Assign employees based on the mode
     * @param {string} mode 
     * @param {string} cityName 
     * @returns {void}
     */
    setEmployeesMode(mode, cityName) {
        this.ns.corporation.getConstants().employeePositions
        if (!Object.values(Config.CORPORATION_MODES).includes(mode))
            return;
        this.removeAssignedEmployees(cityName);
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        if (mode === Config.CORPORATION_MODES.RESEARCH) {
            this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, "Research & Development", office.numEmployees);
        }
        if (mode === Config.CORPORATION_MODES.PRODUCTION) {
            let positions = {};
            let positionsNames = this.ns.corporation.getConstants().employeePositions;
            for (let positionName of positionsNames) {
                positions[positionName] = 0;
            }
            if (office.numEmployees === 3) {
                positions["Operations"] = 1;
                positions["Engineer"] = 1;
                positions["Management"] = 1;
            } else {
                let perPosition = Math.trunc(office.numEmployees / 4);
                let remainder = office.numEmployees - (perPosition * 4);
                positionsNames.splice(positionsNames.indexOf("Research & Development"));
                positionsNames.splice(positionsNames.indexOf("Intern"));
                for (let positionName of positionsNames) {
                    positions[positionName] = perPosition;
                }
                positions["Management"] += remainder;
            }
            for (let positionName in positions) {
                this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, positionName, positions[positionName]);
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["mode", null]
    ]);

    ns.print("Managing employees...");
    let employeesManager = new EmployeesManager(ns, cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!employeesManager.inCity(cityName)) {
            continue;
        }
        employeesManager.hireEmployees(cityName);
        employeesManager.setEmployeesMode(cmd.mode, cityName);
    }
}