/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["target", null],
        ["delay", 0],
        ["phase", null],
        ["port", 0],
        ["attackId", null],
        ["threads", 0]
    ]);

    let start = Date.now();
    let ret = await ns.weaken(cmd.target, { additionalMsec: cmd.delay });
    let end = Date.now();

    let data = {
        attackId: cmd.attackId,
        target: cmd.target,
        phase: cmd.phase,
        time: end - start,
        threads: cmd.threads,
        ret: ret
    }
    let written = false;
    while (!written) {
        written = ns.tryWritePort(cmd.port, data);
        await ns.sleep(200);
    }
}