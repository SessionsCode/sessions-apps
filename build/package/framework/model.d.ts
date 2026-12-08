/**
 * What {@link useModel} (Preact and React) looks for on the object it makes:
 * an optional `start` it calls once the component has mounted. Use it for
 * work that should not run during render — a first fetch, a timer, a
 * listener — and stop that work when `signal` aborts.
 */
export interface ExtensionModel {
    start?(options: {
        readonly signal: AbortSignal;
    }): void | Promise<void>;
}
