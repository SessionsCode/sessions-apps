import { type AppConfiguration, type ExtensionConfiguration, type ExtensionTargetConfiguration } from '../config.ts';
/** The upload endpoint's limit for an image. */
export declare const MAX_ICON_BYTES: number;
export interface LocalApp {
    readonly root: string;
    readonly configurationPath: string;
    readonly configuration: AppConfiguration;
    /** The icon's absolute path, or null when the app declares none. */
    readonly iconPath: string | null;
    readonly extensions: readonly LocalExtension[];
}
export interface LocalExtension {
    readonly root: string;
    readonly configurationPath: string;
    readonly configuration: ExtensionConfiguration;
    /** Targets with their module and query paths resolved to absolute paths. */
    readonly targets: readonly LocalExtensionTarget[];
}
export interface LocalExtensionTarget extends ExtensionTargetConfiguration {
    readonly modulePath: string;
    readonly queryPath: string | null;
}
/** Validates the shape of `sessions.app.json`. */
export declare function parseAppConfiguration(raw: unknown, file?: string): AppConfiguration;
/** Validates the shape of `sessions.extension.json`. */
export declare function parseExtensionConfiguration(raw: unknown, file?: string): ExtensionConfiguration;
export declare function loadLocalExtension(root: string): Promise<LocalExtension>;
/**
 * Loads `sessions.app.json` from `root` and every extension it points at.
 * A directory under an `extensions` glob without a `sessions.extension.json`
 * is skipped, so a `README` or a shared folder can sit beside them.
 */
export declare function loadLocalApp(root?: string): Promise<LocalApp>;
