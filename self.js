// self.js

import { Self } from "core/self";
import { Utils } from "lib/utils";
import { UI } from "lib/ui";

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "SELF"));
    let self = new Self(ns);
    let utils = new Utils(ns);
    utils.killOthers();

    await self.deploy();
};