export class SingularityFactions {
    /** @param {NS} ns */
    constructor(ns) {
        this.ns = ns;
    }

    joinFactions() {
        for (let i in this.ns.enums.FactionName) {
            let factionName = this.ns.enums.FactionName[i];
            this.ns.singularity.joinFaction(factionName);
        }
    }
}