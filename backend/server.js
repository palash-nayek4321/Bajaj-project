// load environment variables from .env
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Utilities
const isValidEdge = (s) => /^[A-Z]->[A-Z]$/.test(s);

function processInputEdges(rawEdges) {
  const invalid_entries = [];
  const duplicate_edges = [];

  const seenEdges = new Set(); // exact duplicates
  const ignoredSet = new Set(); // to keep duplicate_edges unique

  const parents = {}; // child -> parent
  const adjacency = {}; // parent -> [children]
  const nodes = new Set();

  if (!Array.isArray(rawEdges)) return { error: 'data must be an array' };

  for (let entry of rawEdges) {
    if (entry === null || entry === undefined) {
      invalid_entries.push(entry);
      continue;
    }
    const s = String(entry).trim();
    if (!isValidEdge(s)) {
      invalid_entries.push(s);
      continue;
    }

    const [p, c] = s.split('->');
    if (p === c) {
      invalid_entries.push(s);
      continue;
    }

    // exact duplicate
    if (seenEdges.has(s)) {
      if (!ignoredSet.has(s)) {
        duplicate_edges.push(s);
        ignoredSet.add(s);
      }
      continue;
    }

    // multi-parent: if child already has a parent, ignore this assignment
    if (parents[c]) {
      if (!ignoredSet.has(s)) {
        duplicate_edges.push(s);
        ignoredSet.add(s);
      }
      // still mark seenEdges to prevent later exact duplicates being re-added
      seenEdges.add(s);
      continue;
    }

    // keep this edge
    seenEdges.add(s);
    parents[c] = p;

    nodes.add(p);
    nodes.add(c);

    if (!adjacency[p]) adjacency[p] = [];
    adjacency[p].push(c);
    if (!adjacency[c]) adjacency[c] = [];
  }

  // Build undirected adjacency to find connected components
  const undirected = {};
  for (let n of nodes) undirected[n] = new Set();
  for (let parent in adjacency) {
    for (let child of adjacency[parent]) {
      undirected[parent].add(child);
      undirected[child].add(parent);
    }
  }

  const visited = new Set();
  const hierarchies = [];

  const allNodes = Array.from(nodes).sort();

  for (let start of allNodes) {
    if (visited.has(start)) continue;
    // BFS to collect component
    const q = [start];
    visited.add(start);
    const comp = new Set([start]);
    while (q.length) {
      const u = q.shift();
      for (let v of undirected[u]) {
        if (!visited.has(v)) {
          visited.add(v);
          comp.add(v);
          q.push(v);
        }
      }
    }

    const compNodes = Array.from(comp).sort();

    // find root: node that never appears as child in THIS component
    const childSet = new Set();
    for (let n of compNodes) {
      // if n is a child in parents map and its parent is inside comp, count it
      if (parents[n] && comp.has(parents[n])) childSet.add(n);
    }

    const roots = compNodes.filter(n => !childSet.has(n));
    let root = null;
    if (roots.length === 0) {
      // no root exists: choose lexicographically smallest node
      root = compNodes[0];
    } else {
      // choose lexicographically smallest among non-children
      root = roots.sort()[0];
    }

    // detect cycles in this component using DFS on directed edges
    const color = {}; // white undefined, gray visiting, black done
    let has_cycle = false;

    function dfsCycle(u) {
      color[u] = 'gray';
      const children = adjacency[u] || [];
      for (let v of children) {
        if (!comp.has(v)) continue; // only within component
        if (color[v] === 'gray') {
          has_cycle = true; return;
        }
        if (color[v] !== 'black') {
          dfsCycle(v);
          if (has_cycle) return;
        }
      }
      color[u] = 'black';
    }

    for (let n of compNodes) {
      if (color[n] !== 'black') {
        dfsCycle(n);
        if (has_cycle) break;
      }
    }

    if (has_cycle) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
      continue;
    }

    // build tree object (nested)
    function buildTree(u) {
      const node = {};
      const children = (adjacency[u] || []).filter(c => comp.has(c)).sort();
      for (let v of children) {
        node[v] = buildTree(v);
      }
      return node;
    }

    // compute depth (longest root-to-leaf path in nodes count)
    function depthOf(u) {
      const children = (adjacency[u] || []).filter(c => comp.has(c));
      if (children.length === 0) return 1;
      let mx = 0;
      for (let v of children) mx = Math.max(mx, depthOf(v));
      return 1 + mx;
    }

    const tree = {};
    tree[root] = buildTree(root);
    const depth = depthOf(root);

    hierarchies.push({ root, tree, depth, has_cycle: false });
  }

  // summary
  let total_trees = 0, total_cycles = 0;
  let largest_tree_root = null;
  let largest_depth = -1;
  for (let h of hierarchies) {
    if (h.has_cycle) total_cycles++; else total_trees++;
    if (!h.has_cycle) {
      if (h.depth > largest_depth) { largest_depth = h.depth; largest_tree_root = h.root; }
      else if (h.depth === largest_depth && h.root < (largest_tree_root || '\uFFFF')) {
        largest_tree_root = h.root;
      }
    }
  }

  const summary = {
    total_trees,
    total_cycles,
    largest_tree_root: largest_tree_root || null
  };

  return { hierarchies, invalid_entries, duplicate_edges, summary };
}

// Routes
app.get('/', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/bfhl', (req, res) => {
  const body = req.body || {};
  if (!body.data) return res.status(400).json({ error: '`data` field is required and must be an array' });

  const result = processInputEdges(body.data);
  if (result.error) return res.status(400).json({ error: result.error });

  // Use posted credentials when provided, otherwise use the requested defaults
  const response = {
    user_id: body.user_id || 'PalashNayek_20072004',
    email_id: body.email_id || 'palash1315.be23@chitkara.edu.in',
    college_roll_number: body.college_roll_number || '2310991315',
    hierarchies: result.hierarchies,
    invalid_entries: result.invalid_entries,
    duplicate_edges: result.duplicate_edges,
    summary: result.summary
  };

  res.json(response);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
