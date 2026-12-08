// @ts-self-types="./extension.d.ts"
export function extension(targetOrRender, maybeRender) {
    if (typeof targetOrRender === 'function')
        return targetOrRender;
    const target = targetOrRender;
    const render = maybeRender;
    return function renderTarget(root, api) {
        if (api.target !== target) {
            throw new Error(`This module renders "${target}", but it was mounted in "${api.target}". Check the module paths in sessions.extension.json.`);
        }
        return render(root, api);
    };
}
