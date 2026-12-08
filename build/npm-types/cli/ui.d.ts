/**
 * Terminal output for the `sessions` CLI: a few ANSI helpers and a tiny
 * message vocabulary. No dependency, so the CLI installs fast.
 */
export declare const style: {
    bold: (text: string) => string;
    dim: (text: string) => string;
    green: (text: string) => string;
    yellow: (text: string) => string;
    red: (text: string) => string;
    cyan: (text: string) => string;
    violet: (text: string) => string;
    /** A command or value. Colour sets it apart; without colour, backticks do. */
    code: (text: string) => string;
};
export declare class PrintableError extends Error {
    readonly name = "PrintableError";
}
export interface Waiting {
    /** Replaces the text beside the spinner. */
    update(text: string): void;
    /** Clears the spinner line so the next message takes its place. */
    stop(): void;
}
export declare const ui: {
    /** The one-line masthead `sessions login` and `--help` open with. */
    brand(version?: string): string;
    heading(text: string): void;
    success(text: string): void;
    info(text: string): void;
    warn(text: string): void;
    error(text: string): void;
    list(items: readonly string[]): void;
    /** A "Next" block: the commands that usually follow, with what each does. */
    next(commands: readonly (readonly [command: string, what: string])[]): void;
    blank(): void;
    /**
     * A spinner beside `text` while something is pending. Without a terminal to
     * redraw (CI, a pipe) it prints the text once instead.
     */
    wait(text: string): Waiting;
};
/**
 * The candidate closest to `input` by edit distance, when it is close enough
 * to be a typo (`deploi` → `push` is not; `pubish` → `publish` is).
 */
export declare function closest(input: string, candidates: readonly string[]): string | undefined;
