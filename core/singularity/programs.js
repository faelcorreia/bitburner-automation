export class SingularityPrograms {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
    }

    purchaseTor() {
        return this.ns.singularity.purchaseTor();
    }

    purchaseNextProgram() {
        let programs = this.ns.singularity.getDarkwebPrograms().sort((a, b) => {
            return this.ns.singularity.getDarkwebProgramCost(a) - this.ns.singularity.getDarkwebProgramCost(b);
        });
        for (let program of programs) {
            this.ns.tprint(program);
        }
    }
}