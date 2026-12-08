// @ts-self-types="./ui.d.ts"
/**
 * Terminal output for the `sessions` CLI: a few ANSI helpers and a tiny
 * message vocabulary. No dependency, so the CLI installs fast.
 */
const supportsColor = process.stdout.isTTY &&
    process.env.NO_COLOR == null &&
    process.env.TERM !== 'dumb';
/** Whether output can be redrawn in place (spinners, countdowns). */
const interactive = supportsColor && process.stdout.isTTY;
function paint(code, text) {
    return supportsColor ? `\u001b[${code}m${text}\u001b[0m` : text;
}
export const style = {
    bold: (text) => paint(1, text),
    dim: (text) => paint(2, text),
    green: (text) => paint(32, text),
    yellow: (text) => paint(33, text),
    red: (text) => paint(31, text),
    cyan: (text) => paint(36, text),
    violet: (text) => paint(95, text),
    /** A command or value. Colour sets it apart; without colour, backticks do. */
    code: (text) => (supportsColor ? paint(36, text) : `\`${text}\``),
};
export class PrintableError extends Error {
    name = 'PrintableError';
}
/** Hangs continuation lines under the text that follows a status glyph. */
function hang(text) {
    return text.replaceAll('\n', '\n  ');
}
const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
export const ui = {
    /** The one-line masthead `sessions login` and `--help` open with. */
    brand(version) {
        return `${style.violet('▍')}${style.bold('sessions')}  ${style.dim(['apps CLI', version && version !== 'unknown' ? version : null]
            .filter(Boolean)
            .join(' '))}`;
    },
    heading(text) {
        console.log(`\n${style.bold(text)}`);
    },
    success(text) {
        console.log(`${style.green('✔')} ${hang(text)}`);
    },
    info(text) {
        console.log(`${style.cyan('•')} ${hang(text)}`);
    },
    warn(text) {
        console.log(`${style.yellow('!')} ${hang(text)}`);
    },
    error(text) {
        console.error(`${style.red('✖')} ${hang(text)}`);
    },
    list(items) {
        for (const item of items)
            console.log(`  ${style.dim('–')} ${item}`);
    },
    /** A "Next" block: the commands that usually follow, with what each does. */
    next(commands) {
        const width = Math.max(...commands.map(([command]) => command.length)) + 3;
        console.log(`\n${style.bold('Next')}`);
        for (const [command, what] of commands) {
            console.log(`  ${style.cyan(command.padEnd(width))}${what}`);
        }
    },
    blank() {
        console.log();
    },
    /**
     * A spinner beside `text` while something is pending. Without a terminal to
     * redraw (CI, a pipe) it prints the text once instead.
     */
    wait(text) {
        if (!interactive) {
            console.log(`${style.cyan('•')} ${text}`);
            return { update() { }, stop() { } };
        }
        let frame = 0;
        let current = text;
        const draw = () => {
            process.stdout.write(`\r\u001b[2K${style.violet(SPINNER[frame % SPINNER.length])} ${current}`);
            frame++;
        };
        draw();
        const timer = setInterval(draw, 80);
        return {
            update(next) {
                current = next;
            },
            stop() {
                clearInterval(timer);
                process.stdout.write('\r\u001b[2K');
            },
        };
    },
};
/**
 * The candidate closest to `input` by edit distance, when it is close enough
 * to be a typo (`deploi` → `push` is not; `pubish` → `publish` is).
 */
export function closest(input, candidates) {
    let best;
    for (const candidate of candidates) {
        const distance = editDistance(input, candidate);
        if (best == null || distance < best.distance)
            best = { candidate, distance };
    }
    if (best == null)
        return undefined;
    return best.distance <= Math.max(1, Math.floor(best.candidate.length / 3))
        ? best.candidate
        : undefined;
}
function editDistance(a, b) {
    let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let i = 1; i <= a.length; i++) {
        const current = [i];
        for (let j = 1; j <= b.length; j++) {
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        previous = current;
    }
    return previous[b.length];
}
