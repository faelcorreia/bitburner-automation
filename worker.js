import { UI } from "lib/ui";
import { Utils } from "lib/utils";

/** @param {NS} ns  */
export async function main(ns) {
    let utils = new Utils(ns);
    utils.killOthers();
    ns.tprint(UI.generateBanner(ns, "WORKER"));

    let factionsSorted = [
        "Slum Snakes",
        "CyberSec",
        "Tian Di Hui",
        "NiteSec",
        "The Black Hand",
        "Sector-12",
        "Aevum",
        "BitRunners",
        "Daedalus",
        "Illuminati",
        "Tetrads",
        "The Syndicate",
        "The Dark Army",
        "Speakers for the Dead",
        "Netburners"
    ]
    let worksSorted = [
        "hacking",
        "security",
        "field"
    ]

    while (true) {
        let playerFactions = ns.getPlayer().factions;
        let playerAugs = ns.singularity.getOwnedAugmentations();
        let toInstallAugs = ns.singularity.getOwnedAugmentations(true);
        // Checks if have aug to remove out-of-focus penalty
        let focus = !playerAugs.includes("Neuroreceptor Management Implant");
        let money = ns.getPlayer().money;
        for (let factionName of factionsSorted) {
            // Check if joined faction
            if (playerFactions.includes(factionName)) {
                let hasAugToUnlock = false;
                let augs = ns.singularity.getAugmentationsFromFaction(factionName);
                let factionRep = ns.singularity.getFactionRep(factionName);
                for (let aug of augs) {
                    if (!playerAugs.includes(aug) && !toInstallAugs.includes(aug)) {
                        if (factionRep >= ns.singularity.getAugmentationRepReq(aug) && money >= ns.singularity.getAugmentationPrice(aug)) {
                            if (!ns.singularity.purchaseAugmentation(factionName, aug)) {
                                hasAugToUnlock = true;
                            }
                        } else {
                            hasAugToUnlock = true;
                        }
                    }
                }
                if (hasAugToUnlock) {
                    let unlocked = false;
                    let repToDonate = 0;
                    let favorToDonate = ns.getFavorToDonate();
                    let factionFavor = ns.singularity.getFactionFavor(factionName);
                    let factionRep = ns.singularity.getFactionRep(factionName);
                    if (factionFavor < favorToDonate) {
                        let pastReputation = ns.formulas.reputation.calculateFavorToRep(factionFavor);
                        let targetReputation = ns.formulas.reputation.calculateFavorToRep(favorToDonate);
                        repToDonate = targetReputation - pastReputation - factionRep;
                        if (repToDonate <= 0) {
                            unlocked = true;
                        }
                    } else {
                        unlocked = true;
                    }
                    if (!unlocked) {
                        let currentWork = ns.singularity.getCurrentWork();
                        if (!currentWork || currentWork.factionName !== factionName) {
                            let works = ns.singularity.getFactionWorkTypes(factionName).sort((a, b) => worksSorted.indexOf(a) - worksSorted.indexOf(b));
                            if (works.length > 0) {
                                ns.singularity.workForFaction(factionName, works[0], focus);
                                ns.toast(`Working for ${factionName}`);
                                break;
                            }
                        }
                    }
                }
            }
        }
        await ns.sleep(10000);
    }
}