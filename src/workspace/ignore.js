const IGNORED_DIRECTORIES = new Set([
    "node_modules",
    ".git",
    ".vs",
    ".idea",
    "dist",
    "build",
    "bin",
    "obj",
    "coverage",
    "__pycache__",
    ".venv",
    "venv",
    ".next",
    "target",
    "logs",
    ".gradle",
    ".mvn",
    ".cache",
    ".parcel-cache",
    ".turbo",
    ".yarn",
    ".pnp",
    ".pnp.cjs",
    ".pnp.js",
    ".pnp.loader.mjs",
    ".pnp.loader.cjs",
    ".pnp.loader.js"
]);

const IGNORED_FILES = new Set([
    ".env",
    ".DS_Store",
    "Thumbs.db",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml"
]);

const IGNORED_EXTENSIONS = new Set([
    ".exe",
    ".dll",
    ".zip",
    ".log",
    ".db",
    ".sqlite",
    ".pem",
    ".key",
    ".pfx"
]);

export function shouldIgnore(entry) {
    const name = entry.name.toLowerCase();

    if (entry.isSymbolicLink()) {
        return true;
    }

    if (entry.isDirectory()) {
        return IGNORED_DIRECTORIES.has(name);
    }

    if (IGNORED_FILES.has(name)) {
        return true;
    }

    if (name.startsWith(".env.")) {
        return true;
    }

    const extension = name.slice(name.lastIndexOf("."));

    return IGNORED_EXTENSIONS.has(extension);
}