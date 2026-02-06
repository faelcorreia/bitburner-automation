export class PriorityQueue {
    constructor() {
        /**
         * Array to hold the elements of the queue
         * Priority is a number where lower numbers indicate higher priority
         * @type {Array<{element: T, priority: number}>}
         */
        this.queue = [];
    }

    /**
     * Add an element to the queue with a given priority
     * @param {*} element element to be added
     * @param {number} priority priority of the element
     */
    enqueue(element, priority) {
        this.queue.push({ element, priority });
        this.queue.sort((a, b) => a.priority - b.priority);
    }

    /**
     * Remove and return the element with the highest priority
     * @returns {element} the element with the highest priority
     */
    dequeue() {
        return this.queue.shift()?.element;
    }

    /**
     * Check if the queue contains a specific element
     * @param {*} element element to check for
     * @returns {boolean} true if the element is in the queue, false otherwise
     */
    contains(element) {
        console.log(this.queue.length);
        //console.log(element.name, this.queue.some(item => item.element === element));
        return this.queue.some(item => item.element === element);
    }

    /**
     * Check if the queue is empty
     * @returns {boolean} true if the queue is empty, false otherwise
     */
    isEmpty() {
        return this.queue.length === 0;
    }

    /**
     * Get the size of the queue
     * @returns {number} the number of elements in the queue
     */
    getSize() {
        return this.queue.length;
    }
}