export class SingularityPrograms {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
    }

    #purchaseTor() {
        return this.ns.singularity.purchaseTor();
    }

    purchaseNextPrograms() {
        let purchased = false;
        if (this.#purchaseTor()) {
            let programs = this.ns.singularity.getDarkwebPrograms().sort((a, b) => {
                return this.ns.singularity.getDarkwebProgramCost(a) - this.ns.singularity.getDarkwebProgramCost(b);
            });
            for (let program of programs) {
                if (this.ns.singularity.purchaseProgram(program)) {
                    purchased = true;
                }
            }
        }
        return purchased;
    }
}