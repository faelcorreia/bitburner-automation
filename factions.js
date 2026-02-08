import { SingularityFactions } from "core/singularity/factions";
import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import * as Config from "config/config"

const FLAGS = [
    ["loop", false]
];

const COMPANY_SERVERS = {
    "ECorp": "ecorp",
    "MegaCorp": "megacorp",
    "Bachman & Associates": "b-and-a",
    "Blade Industries": "blade",
    "NWO": "nwo",
    "Clarke Incorporated": "clarkinc",
    "OmniTek Incorporated": "omnitek",
    "Four Sigma": "4sigma",
    "KuaiGong International": "kuai-gong",
    "Fulcrum Technologies": "fulcrumtech",
    "Fulcrum Secret Technologies": "fulcrumassets", // O servidor do backdoor é o 'fulcrumassets'
    "Storm Technologies": "stormtech",
    "DefComm": "defcomm",
    "Helios Labs": "helios",
    "VitaLife": "vitalife",
    "Icarus Microsystems": "icarus",
    "Universal Energy": "univ-energy",
    "Global Pharm": "global-pharm",
    "Nova Medical": "nova-med",
    "Z.B. Institute of Technology": "zb-institute",
    "Aevum Police Headquarters": "aevum-police",
    "LexoCorp": "lexo-corp",
    "Alpha Enterprises": "alpha-ent",
    "Rho Construction": "rho-construction",
    "Millenium Fitness": "millenium-fitness",
    "Galactic Cybersystems": "galactic-cyber",
    "Aerocorp": "aerocorp",
    "DeltaOne": "deltaone",
    "Omnia Cybersystems": "omnia",
    "Solaris Space Systems": "solaris",
    "Joe's Guns": "joesguns"
};

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags(FLAGS);

    let singularityFactions = new SingularityFactions(ns);
    let utils = new Utils(ns);
    utils.killOthers();


    while (true) {
        const header = ["FACTION", "STATUS", "REP", "FAVOR", "REP TO DONATE", "REP TO NEXT AUG", "COMPANY REP", "OWNED EX. AUGS"];
        let tableData = [header];
        let factions = singularityFactions.getFactions();
        let allAugs = singularityFactions.getAllAugmentations();

        for (let faction of factions) {
            let factionAugs = singularityFactions.getAugmentations(faction.name);
            let lowestNotOwnedAugByRep = factionAugs.find(aug => !aug.owned);
            let totalOwned = factionAugs.filter(aug => aug.owned).length;
            let totalExclusive = allAugs.filter(aug => aug.factions.length == 1 && aug.factions.includes(faction.name)).length;
            let totalOwnedExclusive = allAugs.filter(aug => aug.factions.length == 1 && aug.factions.includes(faction.name) && aug.owned).length;
            let percentExclusive = totalExclusive > 0 ? ns.formatPercent(totalOwnedExclusive / totalExclusive) : "N/A";

            let nextAugRepNeeded = UI.styleText("ALL OWNED", { color: "green", bold: true });
            let nextAugRepNeededValue = Number.POSITIVE_INFINITY;
            if (lowestNotOwnedAugByRep) {
                if (lowestNotOwnedAugByRep.rep < faction.rep) {
                    nextAugRepNeeded = UI.styleText("AVAILABLE", { color: "yellow", bold: true });
                    nextAugRepNeededValue = 0;
                } else {
                    nextAugRepNeeded = ns.formatNumber(lowestNotOwnedAugByRep.rep - faction.rep);
                    nextAugRepNeededValue = lowestNotOwnedAugByRep.rep - faction.rep;
                }
            }
            let repToDonate = "N/A";
            let favorToDonate = ns.getFavorToDonate();
            if (ns.fileExists("Formulas.exe", "home")) {
                if (faction.favor < favorToDonate) {
                    let pastReputation = ns.formulas.reputation.calculateFavorToRep(faction.favor);
                    let targetReputation = ns.formulas.reputation.calculateFavorToRep(favorToDonate);
                    repToDonate = targetReputation - pastReputation - faction.rep;
                    if (repToDonate < 0) {
                        repToDonate = UI.styleText("RESET", { color: "yellow", bold: true });
                    } else {
                        repToDonate = ns.formatNumber(repToDonate);
                    }
                } else {
                    repToDonate = UI.styleText("ENABLED", { color: "green", bold: true });
                }
            }

            let repObj = singularityFactions.getFactionCompanyRep(faction.name);
            let companyRepNeeded = "N/A";
            if (repObj.companyRep >= 0 && !(faction.joined || faction.invited)) {
                let rep = 4e5;
                if (ns.getServer(COMPANY_SERVERS[repObj.companyName]).backdoorInstalled)
                    rep -= 1e5;
                companyRepNeeded = ns.formatNumber(rep - repObj.companyRep);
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
                percentExclusive,
                nextAugRepNeededValue
            ]);
        }
        tableData = utils.sortTableByColumn(tableData, header.indexOf("FACTION"), (a, b) => a.localeCompare(b));
        tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, (a, b) => b - a);
        tableData = utils.sortTableByColumn(tableData, header.indexOf("STATUS"), (a, b) => a.localeCompare(b));
        if (cmd.loop) {
            ns.ui.clearTerminal();
        }
        ns.tprint(UI.generateBanner(ns, "FACTIONS"));
        ns.tprint("\n" + UI.generateTableView(tableData));
        if (!cmd.loop) {
            break;
        }
        await ns.sleep(Config.VISUALIZATION_INTERVAL);
    }
}
