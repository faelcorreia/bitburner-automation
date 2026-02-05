// File: investor.js

import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import { Figlet } from "vendor/figlet";

const BROKERAGE_RATE = 0.01;
const FORECAST_LONG_BUY_THRESHOLD = 0.6;
const FORECAST_LONG_SELL_THRESHOLD = 0.5;
const FORECAST_SHORT_BUY_THRESHOLD = 0.4;
const FORECAST_SHORT_SELL_THRESHOLD = 0.5;
const BUDGET_PERCENTAGE = 0.9;
const BROKERAGE_PRICE = 100000 * 2;
const TICK_TIME = 6000;
const TOAST_DURATION = 5000;

const FLAGS = [
    ["start", false],
    ["position", false],
    ["stocks", false]
];

class Investor {
    constructor(ns) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.BANNER = "\n" + Figlet.write(Investor.name.toUpperCase(), "ansishadow");
    }

    async start() {
        this.ns.atExit(() => {
            // Sell everything at exit
            let symbols = this.ns.stock.getSymbols();
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let position = this.ns.stock.getPosition(symbol);
                let shares = position[0];
                let soldPrice = this.ns.stock.sellStock(symbol, shares);
                if (soldPrice > 0) {
                    this.ns.toast(symbol + " sold at exit", this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                }
            }
        })
        this.utils.killOthers();
        let keep = this.ns.getPlayer().money * (1 - BUDGET_PERCENTAGE);
        while (true) {
            let factor = this.ns.getPlayer().money >= 1e12 ? 0.05 : 0;
            let budget = this.ns.getPlayer().money - keep;
            let symbols = this.ns.stock.getSymbols();

            // Sells if stock price get beyond the sell threshold
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let forecast = this.ns.stock.getForecast(symbol);
                let position = this.ns.stock.getPosition(symbol);
                let longShares = position[0];
                let shortShares = position[2];
                if (longShares > 0 && forecast < (FORECAST_LONG_SELL_THRESHOLD - factor)) {
                    let soldPrice = this.ns.stock.sellStock(symbol, longShares);
                    if (soldPrice > 0) {
                        this.ns.toast(symbol + " long sold; forecast < long sell threshold (" +
                            this.ns.formatPercent(forecast) + " < " + this.ns.formatPercent(FORECAST_LONG_SELL_THRESHOLD),
                            this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                    }
                }
                try {
                    if (shortShares > 0 && forecast > (FORECAST_SHORT_SELL_THRESHOLD + factor)) {
                        let soldPrice = this.ns.stock.sellShort(symbol, shortShares);
                        if (soldPrice > 0) {
                            this.ns.toast(symbol + " short sold; forecast > short sell threshold (" +
                                this.ns.formatPercent(forecast) + " > " + this.ns.formatPercent(FORECAST_SHORT_SELL_THRESHOLD),
                                this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                        }
                    }
                }
                catch {
                    this.ns.print("Short sell not available");
                }
            }

            // Buys if stock forecast get beyond the buy threshold
            symbols.sort((a, b) => this.ns.stock.getForecast(b) - this.ns.stock.getForecast(a));
            let spent = 0;
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let forecast = this.ns.stock.getForecast(symbol);
                let costPerStock = this.ns.stock.getAskPrice(symbol);
                let position = this.ns.stock.getPosition(symbol);
                let maxShares = this.ns.stock.getMaxShares(symbol);

                if (forecast > (FORECAST_LONG_BUY_THRESHOLD - factor)) {
                    let longShares = Math.min(Math.floor((budget - spent) / costPerStock), maxShares - position[0]);
                    if (longShares * costPerStock * BROKERAGE_RATE > BROKERAGE_PRICE) {
                        let boughtPrice = this.ns.stock.buyStock(symbol, longShares);
                        if (boughtPrice > 0) {
                            this.ns.toast(symbol + " long bought; forecast > long buy threshold (" +
                                this.ns.formatPercent(forecast) + " > " + this.ns.formatPercent(FORECAST_LONG_BUY_THRESHOLD - factor),
                                this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                        }
                        spent += boughtPrice * longShares;
                    }
                }

                try {
                    if (forecast < (FORECAST_SHORT_BUY_THRESHOLD + factor)) {
                        let shortShares = Math.min(Math.floor((budget - spent) / costPerStock), maxShares - position[2]);
                        if (shortShares * costPerStock * BROKERAGE_RATE > BROKERAGE_PRICE) {
                            let boughtPrice = this.ns.stock.buyShort(symbol, shortShares);
                            if (boughtPrice > 0) {
                                this.ns.toast(symbol + " short bought; forecast < short buy threshold (" +
                                    this.ns.formatPercent(forecast) + " < " + this.ns.formatPercent(FORECAST_SHORT_BUY_THRESHOLD + factor),
                                    this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                            }
                            spent += boughtPrice * shortShares;
                        }
                    }
                } catch {
                    this.ns.print("Short buy not available");
                }
            }

            // Wait for next tick
            await this.ns.sleep(TICK_TIME);
        }
    }

    printPositionTable() {
        const header = ["SYMBOL", "LONG #", "LONG $", "SHORT #", "SHORT $", "TOTAL", "FORECAST"];
        let tableData = [header];

        let symbols = this.ns.stock.getSymbols();

        let totalLongShares = 0;
        let totalLongAverage = 0;
        let totalShortShares = 0;
        let totalShortAverage = 0;
        let totalTotal = 0;
        // Sells if stock price get lower than sell threshold
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let position = this.ns.stock.getPosition(symbol);
            let longShares = position[0];
            let longAverage = position[1];
            let shortShares = position[2];
            let shortAverage = position[3];
            let total = longShares * longAverage + shortShares * shortAverage;
            let forecast = this.ns.stock.getForecast(symbol);
            if (longShares > 0 || shortShares > 0) {
                tableData.push([
                    symbol,
                    this.ns.formatNumber(longShares),
                    this.ns.formatNumber(longAverage),
                    this.ns.formatNumber(shortShares),
                    this.ns.formatNumber(shortAverage),
                    this.ns.formatNumber(total),
                    this.ns.formatPercent(forecast),
                    total
                ]);
                totalLongShares += longShares;
                totalLongAverage += longAverage;
                totalShortShares += shortShares;
                totalShortAverage += shortAverage
                totalTotal += total;
            }
        }
        tableData.sort((a, b) => b[b.length - 1] - a[a.length - 1]);
        tableData.push([
            "TOTAL",
            this.ns.formatNumber(totalLongShares),
            this.ns.formatNumber(totalLongAverage),
            this.ns.formatNumber(totalShortShares),
            this.ns.formatNumber(totalShortAverage),
            this.ns.formatNumber(totalTotal),
            "",
        ])
        for (let i = 0; i < tableData[tableData.length - 1].length; i++) {
            tableData[tableData.length - 1][i] = UI.styleText(tableData[tableData.length - 1][i], { color: "yellow", bold: true });
        }
        let markdown = UI.generateMarkdownTable(tableData);
        this.ns.tprint("\n" + markdown);
    }

    printStocksTable() {
        const header = ["SYMBOL", "FORECAST"];
        let tableData = [header];

        let symbols = this.ns.stock.getSymbols();

        // Sells if stock price get lower than sell threshold
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let forecast = this.ns.stock.getForecast(symbol);
            tableData.push([
                symbol,
                this.ns.formatPercent(forecast),
                forecast
            ]);
        }
        tableData.sort((a, b) => b[b.length - 1] - a[a.length - 1])
        let markdown = UI.generateMarkdownTable(tableData);
        this.ns.tprint("\n" + markdown);
    }

    printBanner() {
        this.ns.tprint(this.BANNER);
        this.ns.tprint("Using " + this.ns.formatRam(this.utils.getCurrentScriptRAMUsage()) + " of RAM");
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let investor = new Investor(ns);
    investor.printBanner();

    if (!ns.stock.hasWSEAccount()) {
        ns.tprint("You don't have a WSE Account");
        return;
    }
    if (!ns.stock.hasTIXAPIAccess()) {
        ns.tprint("You don't have TIX API access");
        return;
    }
    if (!ns.stock.has4SData()) {
        ns.tprint("You don't have 4S Data access");
        return;
    }
    if (!ns.stock.has4SDataTIXAPI()) {
        ns.tprint("You don't have 4S TIX API access");
        return;
    }

    let cmd = ns.flags(FLAGS);

    if (cmd.start) {
        await investor.start();
    }
    if (cmd.position) {
        investor.printPositionTable();
    }
    if (cmd.stocks) {
        investor.printStocksTable();
    }
}

export function autocomplete() {
    return FLAGS.map(x => "--" + x[0]);
}