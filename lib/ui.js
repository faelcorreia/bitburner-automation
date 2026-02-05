import { Figlet } from "lib/vendor/figlet";
import { Utils } from "lib/utils";

/**
 * UI Utility class for terminal formatting and styling.
 */
export class UI {
    // ANSI Escape Codes
    static #modifiers = {
        reset: "\u001b[0m",
        bold: "1",
        italic: "3",
        underline: "4",
    };

    static #colors = {
        black: "30",
        red: "31",
        green: "32",
        yellow: "33",
        blue: "34",
        magenta: "35",
        cyan: "36",
        white: "37"
    };

    /**
     * Styles a text string with ANSI escape codes
     * @param {string} text - content to be styled
     * @param {Object} options - styling options.
     * @param {string} [options.color] - color name (e.g., 'green', 'brightRed')
     * @param {boolean} [options.bold] - apply bold style
     * @param {boolean} [options.italic] - apply italic style
     * @param {boolean} [options.underline] - apply underline style
     * @returns {string} formatted string
     */
    static styleText(text, options = {}) {
        let prefix = [];

        if (options.color && this.#colors[options.color]) {
            prefix.push(this.#colors[options.color]);
        }
        if (options.bold) prefix.push(this.#modifiers.bold);
        if (options.italic) prefix.push(this.#modifiers.italic);
        if (options.underline) prefix.push(this.#modifiers.underline);

        return `\u001b[${prefix.join(";")}m${text}${this.#modifiers.reset}`;
    }

    /**
     * Generate markdown visualization for 2D Array
     * @param {string[][]} tableData 
     * @returns {string}
     */
    static generateMarkdownTable(tableData) {
        if (!tableData || tableData.length === 0) return "";

        for (let i = 0; i < tableData[0].length; i++) {
            tableData[0][i] = UI.styleText(tableData[0][i], { bold: true });
        }

        // Regex to identify ANSI escape codes (colors/styles)
        const ansiRegex = /\u001b\[[0-9;]*m/g;
        const getVisibleLength = (str) => String(str).replace(ansiRegex, "").length;
        // Calculate the maximum width for each column
        const columnWidths = tableData[0].map((_, colIndex) => {
            return Math.max(...tableData.map(row => getVisibleLength(row[colIndex])));
        });
        // Helper function to format a single row with padding
        const formatRow = (row) => {
            return "| " + row.map((cell, i) => {
                const strCell = String(cell);
                const padding = " ".repeat(columnWidths[i] - getVisibleLength(strCell));
                return strCell + padding;
            }).join(" | ") + " |";
        };
        // Create the Header row
        const header = formatRow(tableData[0]);
        // Create the Separator row (---)
        const separator = "| " + columnWidths.map(width => "-".repeat(width)).join(" | ") + " |";
        // Adjust rows to match the number of columns in the header
        let newTableData = tableData.slice(1);
        for (let i = 0; i < newTableData.length; i++) {
            newTableData[i] = newTableData[i].slice(0, tableData[0].length);
        }
        // Create the Data rows
        const body = newTableData.map(formatRow).join("\n");

        return `${header}\n${separator}\n${body}`;
    }

    /**
     * Generate banner text using Figlet
     * @param {NS} ns 
     * @param {string} text 
     * @returns {string}
     */
    static generateBanner(ns, text) {
        let banner = "\n" + Figlet.write(text, "ansishadow");
        banner += "Using " + ns.formatRam(Utils.getCurrentScriptRAMUsage(ns)) + " of RAM";
        return banner;
    }
}