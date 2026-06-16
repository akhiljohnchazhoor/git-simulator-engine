function Branch(name, commit) {
    this.name = name
    this.commit = commit
}

function Git(name) {
    this.name = name
    this.lastCommitId = -1
    this.branches = []
    let master = new Branch("master", null)
    this.branches.push(master)
    this.HEAD = master
}

function Commit(id, parent, message, parent2 = null) {
    this.id = id
    this.parent = parent
    this.parent2 = parent2
    this.message = message
}

Git.prototype.commit = function (message) {
    let commit = new Commit(++this.lastCommitId, this.HEAD.commit, message)
    this.HEAD.commit = commit
    return commit
}

Git.prototype.log = function () {
    let history = []
    let queue = []
    let visited = new Set()

    if (this.HEAD && this.HEAD.commit) {
        queue.push(this.HEAD.commit)
    }

    while (queue.length > 0) {
        // 1. Grab the next commit in the queue
        let current = queue.shift()

        // 2. If we already visited this commit, skip it so we don't get stuck in a loop
        if (visited.has(current.id)) {
            continue
        }

        // 3. Mark it as visited and add it to our final history array
        visited.add(current.id)
        history.push(current)

        // 4. If it has a primary parent, add it to the queue to explore later
        if (current.parent) {
            queue.push(current.parent)
        }

        // 5. If it has a SECOND parent (it's a merge commit!), add that to the queue too
        if (current.parent2) {
            queue.push(current.parent2)
        }
    }

    // 6. Because we explored multiple branches at different speeds, 
    // the array might be slightly out of order. We sort it by ID descending (newest first).
    history.sort((a, b) => b.id - a.id)

    return history
}

Git.prototype.checkout = function (branchName) {
    for (var i = this.branches.length; i--;) {
        if (this.branches[i].name === branchName) {
            console.log("Switched to existing branch: " + branchName)
            this.HEAD = this.branches[i]
            return this
        }
    }

    var newBranch = new Branch(branchName, this.HEAD.commit)
    this.branches.push(newBranch)
    this.HEAD = newBranch

    console.log("Switched to new branch: " + branchName)
    return this
}

Git.prototype.findAncestor = function (commitA, commitB) {
    let pathA = new Set()
    let currentA = commitA

    while (currentA) {
        pathA.add(currentA)
        currentA = currentA.parent
    }

    let currentB = commitB
    while (currentB) {
        if (pathA.has(currentB)) {
            return currentB
        }
        currentB = currentB.parent
    }

    return null
}

Git.prototype.merge = function (targetBranchName) {
    // 1. Find the target branch object
    let targetBranch = this.branches.find(b => b.name === targetBranchName);
    if (!targetBranch) {
        console.log("Branch does not exist.");
        return this;
    }

    let headCommit = this.HEAD.commit;
    let targetCommit = targetBranch.commit;

    // 2. Find where they diverged
    let ancestor = this.findAncestor(headCommit, targetCommit);

    //Scenario A: Already up to date
    if (ancestor === targetCommit) {
        console.log("Already up-to-date.");
        return this;
    }

    //Scenario B: Fast-Forward Merge
    if (ancestor === headCommit) {
        console.log("Fast-forwarding to " + targetBranchName);
        this.HEAD.commit = targetCommit;
        return this;
    }

    //Scenario C: 3-Way Merge (True Merge)
    console.log("Merge made by the 'recursive' strategy.");

    //Special convergence node
    let mergeMessage = `Merge branch '${targetBranchName}' into ${this.HEAD.name}`;
    let mergeCommit = new Commit(++this.lastCommitId, headCommit, mergeMessage, targetCommit);

    this.HEAD.commit = mergeCommit

    return this
}

Git.prototype.rebase = function (targetBranchName) {
    let targetBranch = this.branches.find(b => b.name === targetBranchName);
    if (!targetBranch) return this;

    let headCommit = this.HEAD.commit;
    let targetCommit = targetBranch.commit;
    let ancestor = this.findAncestor(headCommit, targetCommit);

    //If already up-to-date or fast-forward, rebase does nothing or acts like a fast-forward
    if (ancestor === targetCommit || ancestor === headCommit) {
        console.log("Already up-to-date or fast-forwarded.");
        this.HEAD.commit = targetCommit;
        return this;
    }

    //1. Gather all the unique commits on our current branch (back to the ancestor)
    let commitsToReplay = [];
    let current = headCommit;
    while (current !== ancestor) {
        commitsToReplay.push(current);
        current = current.parent;
    }

    //The array is backwards (newest to oldest). Reverse it to chronological order.
    commitsToReplay.reverse();

    //2. Detach HEAD and move it directly to the target branch (the "base")
    console.log(`Rebasing ${this.HEAD.name} onto ${targetBranchName}`);
    this.HEAD.commit = targetCommit;

    //3. Replay the commits by creating brand new nodes on top of the new base
    for (let i = 0; i < commitsToReplay.length; i++) {
        this.commit(commitsToReplay[i].message);
    }

    return this;
}

module.exports = Git