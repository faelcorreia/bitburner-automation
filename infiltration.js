// File: infiltration.js

import { UI } from "lib/ui";

const HEADER = ["LOC", "CITY", "START SEC", "MAX SEC", "DIFFICULTY", "REP", "CASH", "SOA"];

/** @param {NS} ns */
export async function main(ns) {
    let locations = ns.infiltration.getPossibleLocations();
    let tableData = [HEADER];
    for (let i = 0; i < locations.length; i++) {
        let location = locations[i];
        let infiltration = ns.infiltration.getInfiltration(location.name);
        tableData.push([
            location.name,
            location.city,
            ns.formatNumber(infiltration.startingSecurityLevel),
            ns.formatNumber(infiltration.maxClearanceLevel),
            ns.formatNumber(infiltration.difficulty),
            ns.formatNumber(infiltration.reward.tradeRep),
            ns.formatNumber(infiltration.reward.sellCash),
            ns.formatNumber(infiltration.reward.SoARep),
            infiltration.reward.tradeRep
        ]);
    }
    tableData.sort((a, b) => b[b.length - 1] - a[a.length - 1]);
    ns.tprint("\n" + UI.generateMarkdownTable(tableData));
}