/**
 * `sessions types`: validates every `.graphql` document in the app's
 * extensions against the extension API and writes a `*.graphql.d.ts` beside
 * each. `sessions build` and `sessions push` run it first, too.
 */
export declare function types({ root }?: {
    root?: string;
}): Promise<import("../build.ts").GeneratedTypes[]>;
