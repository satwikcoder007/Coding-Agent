export function buildWorkspaceTree(structure) {
    //in this function we create a the hiereachical tree structure of the workspace 
    // we use the relative path of each file and directory
    // now for each path we first split it intro parts then begin traversing from root if that part 
    // already exists in the children of the current node we move to that node else we create a new node and move to that node 
    const root = {
        name: ".",
        isDirectory: true,
        children: new Map()
    };

    function insert(relativePath, isDirectory) {

        const parts = relativePath.split("/");
        let current = root;

        parts.forEach((part, index) => {

            if (!current.children.has(part)) {
                current.children.set(part, {
                    name: part,
                    isDirectory: isDirectory || index < parts.length - 1,
                    children: new Map()
                });
            }

            current = current.children.get(part);
        });
    }

    structure.directories.forEach(dir => insert(dir, true));
    structure.files.forEach(file => insert(file, false));

    return root;
}
export function findNode(root, relativePath = ".") {

    if (!root) {
        throw new Error("Workspace has not been scanned.");
    }

    if (relativePath === ".") {
        return root;
    }

    const parts = relativePath.split("/");
    let current = root;

    for (const part of parts) {

        if (!current.isDirectory || !current.children.has(part)) {
            throw new Error(`Path not found in workspace tree: ${relativePath}`);
        }

        current = current.children.get(part);
    }

    return current;
}
