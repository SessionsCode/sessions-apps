// @ts-self-types="./api.d.ts"
import { resolveToken, sessionsOrigin } from './credentials.js';
import { PrintableError, style } from './ui.js';
import { command } from './invocation.js';
/** The token is missing, revoked or not a developer token at all. */
export class InvalidTokenError extends PrintableError {
}
/**
 * A minimal GraphQL client over `fetch` for the public API, authenticated
 * with the developer token. The operations the CLI needs are small enough to
 * carry inline, typed by hand — the CLI is a leaf and has no codegen step.
 */
export class DeveloperApi {
    origin;
    #token;
    constructor(token, origin = sessionsOrigin()) {
        this.#token = token;
        this.origin = origin;
    }
    /**
     * The API as the current developer. With `verify`, the token is checked
     * up front, so a command that builds before it uploads fails before the
     * build rather than halfway through the upload, with an error that says
     * which token was wrong.
     */
    static async fromCredentials({ verify = false, } = {}) {
        const resolved = await resolveToken();
        if (resolved == null) {
            throw new PrintableError(`You are not signed in. Run ${style.code(command('login'))} first, or set ${style.code('SESSIONS_ACCESS_TOKEN')}.`);
        }
        const api = new DeveloperApi(resolved.token);
        if (verify) {
            try {
                await api.whoAmI();
            }
            catch (error) {
                if (!(error instanceof InvalidTokenError))
                    throw error;
                throw new PrintableError(resolved.source === 'environment'
                    ? `${style.code('SESSIONS_ACCESS_TOKEN')} is not a valid developer token.\n${style.dim('Check it, or unset it to use')} ${style.code(command('login'))}${style.dim('.')}`
                    : `Your sign-in on this machine no longer works. Run ${style.code(command('login'))} again.`);
            }
        }
        return api;
    }
    async run(query, variables = {}) {
        const response = await fetch(`${this.origin}/api/graphql`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                Authorization: `Bearer ${this.#token}`,
                'User-Agent': 'sessions-cli',
            },
            body: JSON.stringify({ query, variables }),
        });
        if (response.status === 401) {
            throw new InvalidTokenError(`Sessions rejected the developer token. Run ${style.code(command('login'))} again.`);
        }
        if (!response.ok) {
            const body = await response.text().catch(() => '');
            throw new PrintableError(`Sessions answered ${response.status} ${response.statusText} at ${this.origin}.${body ? `\n${body.slice(0, 500)}` : ''}`);
        }
        const result = (await response.json());
        if (result.errors?.length) {
            throw new PrintableError(result.errors.map((error) => error.message).join('\n'));
        }
        if (result.data == null) {
            throw new PrintableError('Sessions returned no data.');
        }
        return result.data;
    }
    async whoAmI() {
        const data = await this.run(`query SessionsCliViewer { me { user { id name { full } email } } }`);
        if (data.me == null) {
            throw new InvalidTokenError('The developer token does not resolve to a user.');
        }
        const { user } = data.me;
        return { id: user.id, name: user.name.full, email: user.email };
    }
    async findApp(handle) {
        const data = await this.run(`query SessionsCliApp($handle: String!) {
        me { app(handle: $handle) { ...App } }
      }
      ${APP_FRAGMENT}`, { handle });
        // Without a viewer the app can't be looked up at all; reporting "no
        // such app" here sent `push` off to create one it already had.
        if (data.me == null) {
            throw new InvalidTokenError('The developer token does not resolve to a user.');
        }
        return data.me.app;
    }
    async createApp(input) {
        const data = await this.run(`mutation SessionsCliCreateApp($handle: String!, $name: String!, $description: String) {
        createApp(handle: $handle, name: $name, description: $description) {
          app { ...App }
          errors { field message }
        }
      }
      ${APP_FRAGMENT}`, input);
        return unwrap(data.createApp.app, data.createApp.errors, 'create the app');
    }
    async updateApp(input) {
        const data = await this.run(`mutation SessionsCliUpdateApp($id: ID!, $name: String, $description: String, $icon: EntityRef) {
        updateApp(id: $id, name: $name, description: $description, icon: $icon) {
          app { ...App }
          errors { field message }
        }
      }
      ${APP_FRAGMENT}`, {
            id: input.id,
            name: input.name,
            description: input.description,
            icon: input.icon == null ? undefined : { id: input.icon },
        });
        return unwrap(data.updateApp.app, data.updateApp.errors, 'update the app');
    }
    /**
     * Uploads an image to `POST /api/upload` as the token's user, returning the
     * stored `Image`'s global id.
     */
    async uploadImage(file) {
        const form = new FormData();
        form.append('file', new Blob([file.bytes], {
            type: file.contentType,
        }), file.filename);
        const response = await fetch(`${this.origin}/api/upload`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${this.#token}`,
                'User-Agent': 'sessions-cli',
            },
            body: form,
        });
        const body = (await response.json().catch(() => null));
        if (!response.ok || body?.id == null) {
            throw new PrintableError(`Could not upload ${file.filename}: ${body?.error ?? `${response.status} ${response.statusText}`}.`);
        }
        return { id: body.id, url: body.url ?? '' };
    }
    async createExtension(input) {
        const data = await this.run(`mutation SessionsCliCreateExtension($app: EntityRef!, $handle: String!, $name: String!, $description: String) {
        createAppExtension(app: $app, handle: $handle, name: $name, description: $description) {
          extension { ...Extension }
          errors { field message }
        }
      }
      ${EXTENSION_FRAGMENT}`, {
            app: { id: input.app },
            handle: input.handle,
            name: input.name,
            description: input.description,
        });
        return unwrap(data.createAppExtension.extension, data.createAppExtension.errors, 'create the extension');
    }
    async updateExtension(input) {
        const data = await this.run(`mutation SessionsCliUpdateExtension($id: ID!, $name: String, $description: String) {
        updateAppExtension(id: $id, name: $name, description: $description) {
          extension { ...Extension }
          errors { field message }
        }
      }
      ${EXTENSION_FRAGMENT}`, input);
        return unwrap(data.updateAppExtension.extension, data.updateAppExtension.errors, 'update the extension');
    }
    async pushVersion(input) {
        const data = await this.run(`mutation SessionsCliPush($extension: EntityRef!, $apiVersion: String!, $targets: [AppExtensionVersionTargetInput!]!, $translations: [AppExtensionTranslationInput!]) {
        pushAppExtensionVersion(extension: $extension, apiVersion: $apiVersion, targets: $targets, translations: $translations) {
          version { ...Version }
          errors { field message }
        }
      }
      ${VERSION_FRAGMENT}`, {
            extension: { id: input.extension },
            apiVersion: input.apiVersion,
            targets: input.targets,
            translations: input.translations ?? [],
        });
        return unwrap(data.pushAppExtensionVersion.version, data.pushAppExtensionVersion.errors, 'push the version');
    }
    async publishVersion(id) {
        const data = await this.run(`mutation SessionsCliPublish($id: ID!) {
        publishAppExtensionVersion(id: $id) {
          version { ...Version }
          errors { field message }
        }
      }
      ${VERSION_FRAGMENT}`, { id });
        return unwrap(data.publishAppExtensionVersion.version, data.publishAppExtensionVersion.errors, 'publish the version');
    }
    async revokeToken(id) {
        await this.run(`mutation SessionsCliRevoke($id: ID!) {
        revokeDeveloperAccessToken(id: $id) { errors { message } }
      }`, { id });
    }
}
const VERSION_FRAGMENT = `fragment Version on AppExtensionVersion {
  id number status targets { target query scriptUrl }
}`;
const EXTENSION_FRAGMENT = `fragment Extension on AppExtension {
  id handle name description
  latestVersion { ...Version }
  activeVersion { id number }
}
${VERSION_FRAGMENT}`;
const APP_FRAGMENT = `fragment App on App {
  id handle name description icon { id }
  extensions { ...Extension }
}
${EXTENSION_FRAGMENT}`;
function unwrap(value, errors, what) {
    if (value != null && errors.length === 0)
        return value;
    const detail = errors
        .map((error) => error.field ? `${error.field}: ${error.message}` : error.message)
        .join('\n');
    throw new PrintableError(`Could not ${what}.${detail ? `\n${detail}` : ''}`);
}
