import path from "node:path";
import fs from "node:fs";

export class Workspace {
    constructor(rootPath = process.cwd()) {
        this.rootPath = fs.realpathSync(path.resolve(rootPath));

        if (!fs.statSync(this.rootPath).isDirectory()) {
            throw new Error("Workspace must be a directory.");
        }

        this.name = path.basename(this.rootPath) || this.rootPath;
        this.createdAt = fs.statSync(this.rootPath).birthtime;
    }

    getRootPath() {
        return this.rootPath;
    }

    getInfo() {
        return {
            name: this.name,
            rootPath: this.rootPath,
            createdAt: this.createdAt,
        };
    }
}