
export class SingularityFactions {
    /** @param {NS} ns */
    constructor(ns) {
        this.ns = ns;
    }

    /**
     * Returns an array containing all factions
     * @returns {object[]}
     */
    getFactions() {
        let factions = [];
        let joinedFactions = this.ns.getPlayer().factions;
        let invitations = this.ns.singularity.checkFactionInvitations();
        for (let i in this.ns.enums.FactionName) {
            let factionName = this.ns.enums.FactionName[i];
            factions.push({
                name: factionName,
                favor: this.ns.singularity.getFactionFavor(factionName),
                rep: this.ns.singularity.getFactionRep(factionName),
                joined: joinedFactions.includes(factionName),
                invited: invitations.includes(factionName)
            });
        }
        return factions;
    }

    /**
     * Returns the company reputation for a faction if it is a company faction, otherwise returns -1
     * @param {string} factionName 
     * @returns 
     */
    getFactionCompanyRep(factionName) {
        let companyRep = -1;
        let companyName = null;
        if (factionName === "Fulcrum Secret Technologies") {
            companyName = "Fulcrum Technologies";
            companyRep = this.ns.singularity.getCompanyRep(companyName);
        } else {
            for (let i in this.ns.enums.CompanyName) {
                if (factionName === this.ns.enums.CompanyName[i]) {
                    companyName = this.ns.enums.CompanyName[i];
                    companyRep = this.ns.singularity.getCompanyRep(companyName);
                    break;
                }
            }
        }
        return { companyName, companyRep };
    }

    /**
     * Returns an array containing all augmentations for a faction
     * @param {string} factionName 
     * @returns {object[]}
     */
    getAugmentations(factionName) {
        let augmentations = [];
        let factionAugmentations = this.ns.singularity.getAugmentationsFromFaction(factionName);
        let ownedAugmentations = this.ns.singularity.getOwnedAugmentations(true);
        for (let i in factionAugmentations) {
            let augName = factionAugmentations[i];
            augmentations.push({
                name: augName,
                price: this.ns.singularity.getAugmentationPrice(augName),
                rep: this.ns.singularity.getAugmentationRepReq(augName),
                stats: this.ns.singularity.getAugmentationStats(augName),
                owned: ownedAugmentations.includes(augName)
            });
        }
        return augmentations;
    }

    /**
     * Returns an object containing all augmentations across all factions
     * @returns {object[]}
     */
    getAllAugmentations() {
        let allAugmentations = {};
        let factions = this.getFactions();
        for (let faction of factions) {
            let factionAugmentations = this.getAugmentations(faction.name);
            for (let aug of factionAugmentations) {
                if (!allAugmentations[aug.name]) {
                    allAugmentations[aug.name] = aug;
                    aug.factions = [faction.name];
                } else {
                    allAugmentations[aug.name].factions.push(faction.name);
                }
            }
        }
        return Object.values(allAugmentations);
    }

    /**
     * Joins all factions
     */
    joinFactions() {
        for (let i in this.ns.enums.FactionName) {
            let factionName = this.ns.enums.FactionName[i];
            this.ns.singularity.joinFaction(factionName);
        }
    }
}