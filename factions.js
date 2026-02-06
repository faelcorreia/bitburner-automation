import { SingularityFactions } from "core/singularity/factions";
import { UI } from "lib/ui";
import { Utils } from "lib/utils";

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "FACTIONS"));
    let singularityFactions = new SingularityFactions(ns);
    let utils = new Utils(ns);
    const header = ["FACTION", "STATUS", "REP", "FAVOR", "DONATE (REP)", "NEXT AUG (REP)", "COMPANY REP", "OWNED AUGS", "OWNED EX. AUGS"];
    let tableData = [header];
    let factions = singularityFactions.getFactions();
    let allAugs = singularityFactions.getAllAugmentations();
    for (let faction of factions) {
        let factionAugs = singularityFactions.getAugmentations(faction.name);
        factionAugs.sort((a, b) => a.rep - b.rep);
        let lowestNotOwnedAugByRep = factionAugs.find(aug => !aug.owned);
        let totalOwned = factionAugs.filter(aug => aug.owned).length;
        let totalExclusive = allAugs.filter(aug => aug.factions.length == 1 && aug.factions.includes(faction.name)).length;
        let totalOwnedExclusive = allAugs.filter(aug => aug.factions.length == 1 && aug.factions.includes(faction.name) && aug.owned).length;
        let percentTotal = ns.formatPercent(totalOwned / factionAugs.length);
        let percentExclusive = totalExclusive > 0 ? ns.formatPercent(totalOwnedExclusive / totalExclusive) : "N/A";

        let nextAugRepNeeded = UI.styleText("ALL OWNED", { color: "green", bold: true });
        let nextAugRepNeededValue = Number.POSITIVE_INFINITY;
        if (lowestNotOwnedAugByRep) {
            if (lowestNotOwnedAugByRep.rep < faction.rep) {
                nextAugRepNeeded = UI.styleText("AVAILABLE", { color: "yellow", bold: true });
                nextAugRepNeededValue = 0;
            } else {
                nextAugRepNeeded = "+" + ns.formatNumber(lowestNotOwnedAugByRep.rep - faction.rep);
                nextAugRepNeededValue = lowestNotOwnedAugByRep.rep - faction.rep;
            }
        }
        let repToDonate = "N/A";
        if (ns.fileExists("Formulas.exe", "home")) {
            if (faction.favor < 150) {
                repToDonate = ns.formulas.reputation.calculateFavorToRep(150 - faction.favor) - faction.rep;
                if (repToDonate < 0) {
                    repToDonate = UI.styleText("RESET", { color: "yellow", bold: true });
                } else {
                    repToDonate = "+" + ns.formatNumber(repToDonate);
                }
            } else {
                repToDonate = UI.styleText("ENABLED", { color: "green", bold: true });
            }
        }

        let companyRep = singularityFactions.getFactionCompanyRep(faction.name);
        let companyRepNeeded = "N/A";
        if (companyRep >= 0 && !(faction.joined || faction.invited)) {
            companyRepNeeded = "+" + ns.formatNumber(400000 - companyRep);
        }
        let status = null;
        if (totalOwned / factionAugs.length === 1) {
            status = UI.styleText("NOT JOINED", { color: "green", bold: true });
        } else {
            status = UI.styleText("NOT JOINED", { color: "red", bold: true });
        }
        if (faction.joined) {
            status = UI.styleText("JOINED", { color: "green", bold: true });
        } else if (faction.invited) {
            status = UI.styleText("INVITED", { color: "yellow", bold: true });
        }

        tableData.push([
            UI.styleText(faction.name, { color: "cyan", bold: true }),
            status,
            ns.formatNumber(faction.rep),
            ns.formatNumber(faction.favor),
            repToDonate,
            nextAugRepNeeded,
            companyRepNeeded,
            percentTotal,
            percentExclusive,
            nextAugRepNeededValue
        ]);
    }
    ns.tprint(ns.formulas.reputation.calculateFavorToRep(150))
    tableData = utils.sortTableByColumn(tableData, header.indexOf("FACTION"), true);
    tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, false);
    tableData = utils.sortTableByColumn(tableData, header.indexOf("STATUS"), true);
    ns.tprint("\n" + UI.generateTableView(tableData));
}
