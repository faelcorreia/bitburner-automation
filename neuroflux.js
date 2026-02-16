const FACTIONS = [
    // Early Game / City Factions
    "CyberSec", "Tian Di Hui", "Netburners", "Sector-12", "Chongqing",
    "New Tokyo", "Ishima", "Aevum", "Volhaven",

    // Hacker Groups
    "BitRunners", "The Black Hand", "NiteSec",

    // Megacorporations (Precisa de 200k+ de reputação nelas)
    "ECorp", "MegaCorp", "KuaiGong International", "Four Sigma", "NWO",
    "Blade Industries", "OmniTek Incorporated", "Bachman & Associates",
    "Clarke Incorporated", "Fulcrum Secret Technologies",

    // Criminal Organizations
    "Slum Snakes", "Tetrads", "Syndicate", "The Dark Army", "The Syndicate", "Speakers for the Dead", "The Covenant",

    // Late Game / Special
    "Daedalus", "The Illuminati", "The Wine Merchants", "The Iron Gym",

    // Endgame (Spoilers)
    "Bladeburners", "Church of the Machine God", "Shadows of Anarchy"
];

const FLAGS = [
    ["faction", null]
];

/** @param {NS} ns  */
export async function main(ns) {
    let cmd = ns.flags(FLAGS);
    if (!cmd.faction)
        ns.exit();
    while (true) {
        let cost = ns.singularity.getAugmentationPrice("NeuroFlux Governor");
        if (cost < ns.getPlayer().money) {
            ns.singularity.purchaseAugmentation(cmd.faction, "NeuroFlux Governor");
            await ns.sleep(200);
        } else {
            ns.exit();
        }
    }
}

export function autocomplete(data, args) {
    if (args[0] === "--faction") {
        return FACTIONS.map(x => "\"" + x + "\"");
    }
    return FLAGS.map(x => "--" + x[0]);
}