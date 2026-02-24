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
            let bought = ns.singularity.purchaseAugmentation(cmd.faction, "NeuroFlux Governor");
            if (!bought) {
                ns.exit();
            }
        } else {
            ns.exit();
        }
    }
}

export function autocomplete(data, args) {
    let factions = Object.values(data.enums.FactionName).map(x => `"${x}"`);
    if (args[args.length - 1] == "--faction" || (args[args.length - 2] == "--faction" && !factions.includes(args[args.length - 1]))) {
        return factions;
    }
    return FLAGS.map(x => `--${x[0]}`);
}