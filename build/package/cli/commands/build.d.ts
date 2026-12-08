/**
 * `sessions build`: generates the `*.graphql.d.ts` types, then bundles every
 * extension into `.sessions/build/`.
 */
export declare function build({ root }?: {
    root?: string;
}): Promise<import("../build.js").BuiltExtension[]>;
