import path from "node:path";
import fs from "node:fs";
import { scanDirectory } from "./scanner.js";
import { createHash } from "node:crypto";
import { buildWorkspaceTree } from "./workspaceTree.js";
export class Workspace {
    constructor(rootPath = process.cwd()) {
        this.rootPath = fs.realpathSync(path.resolve(rootPath));

        if (!fs.statSync(this.rootPath).isDirectory()) {
            throw new Error("Workspace must be a directory.");
        }

        this.name = path.basename(this.rootPath) || this.rootPath;
        this.createdAt = fs.statSync(this.rootPath).birthtime;
        this.files = [];
        this.directories = [];
        this.skipped = [];
        this.lastScannedAt = null;
        this.truncated = false;
        this.fingerprint = null;
        this.analysis = null;
        this.lastAnalysisAt = null;
        this.tree = null;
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
    async scan() {
        const findings = await scanDirectory(this.rootPath);
        const newFingerprint = this.getFingerprint(findings);
        if(this.fingerprint !== newFingerprint){
            this.analysis = null;
            this.lastAnalysisAt = null;
            this.tree = buildWorkspaceTree(findings);
        }
        this.files = findings.files;
        this.directories = findings.directories;
        this.skipped = findings.skipped;
        this.truncated = findings.truncated;
        this.lastScannedAt = new Date();
        this.fingerprint = newFingerprint;
        return this.getStructure();
    }
    getStructure() {
        return{
            files: this.files,
            directories: this.directories,
            totalFiles: this.files.length,
            totalDirectories: this.directories.length,
            skipped: this.skipped,
            lastScannedAt: this.lastScannedAt,
            truncated: this.truncated,
        }
    }
    getFingerprint(findings) {
        const data = JSON.stringify({
            files: findings.files,
            directories: findings.directories,
            truncated: findings.truncated,
        });
        return createHash("sha256").update(data).digest("hex");
    }
    setAnalysis(analysis) {
        this.analysis = analysis;
        this.lastAnalysisAt = new Date();
    }

    getAnalysis() {
        return this.analysis;
    }
    getTree() {
        return this.tree;
    }
}