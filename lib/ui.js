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
}