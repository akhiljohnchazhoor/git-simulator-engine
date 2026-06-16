const Git = require('./Git.js')

let repo1 = new Git("my-repo") //git init

repo1.commit("Make commit work") //git commit -m "Make commit work"

console.log("--- Running Basic Commit Tests ---")
let repo2 = new Git("test1")
repo2.commit("Initial commit")
repo2.commit("Change 1")

let log = repo2.log() //git log
console.assert(log.length === 2)
console.assert(!!log[0] && log[0].id === 1)
console.assert(!!log[1] && log[1].id === 0)
console.log("✔ Basic Commits Passed")

console.log("\n--- Running Branch Checkout Tests ---")
let repo3 = new Git("test2")
repo3.commit("Second commit")

console.assert(repo3.HEAD.name === "master")
repo3.checkout("testing") //git checkout
console.assert(repo3.HEAD.name === "testing")
repo3.checkout("master")
console.assert(repo3.HEAD.name === "master")
repo3.checkout("testing")
console.assert(repo3.HEAD.name === "testing")

let repo4 = new Git("test3")
repo4.commit("Third commit")
repo4.commit("Change")

function historyToIdMapper(history) {
    let ids = history.map(function (commit) {
        return commit.id
    })
    return ids.join("-")
}

console.assert(historyToIdMapper(repo4.log()) === "1-0")

repo4.checkout("testing")
repo4.commit("Change 2")

console.assert(historyToIdMapper(repo4.log()) === "2-1-0")

repo4.checkout("master")
console.assert(historyToIdMapper(repo4.log()) === "1-0")

repo4.commit("Change 3")
console.assert(historyToIdMapper(repo4.log()) === "3-1-0")
console.log("✔ Branch Checkout Passed")

console.log("\n--- Running Merge Tests ---")
let repo5 = new Git("advanced-test")
repo5.commit("Initial (0)")

repo5.checkout("feature")
repo5.commit("Feature commit (1)")

repo5.checkout("master")
repo5.commit("Master commit (2)")

// Let's execute a 3-Way Merge
repo5.merge("feature")

console.assert(historyToIdMapper(repo5.log()) === "3-2-1-0")
console.log("Merge successful! History: " + historyToIdMapper(repo5.log()))

// Let's test a Rebase
let repo6 = new Git("rebase-test")
repo6.commit("Initial (0)")

repo6.checkout("feature")
repo6.commit("Feature commit (1)")

repo6.checkout("master")
repo6.commit("Master commit (2)")

// Switch to feature and rebase onto master
repo6.checkout("feature")
repo6.rebase("master") // Rewrites history!


console.assert(historyToIdMapper(repo6.log()) === "3-2-0")
console.log("Rebase successful! History: " + historyToIdMapper(repo6.log()))