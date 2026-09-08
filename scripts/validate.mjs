#!/usr/bin/env node
/**
 * Validate this repo against the Cursor plugin marketplace layout before
 * submitting it. Enforces the rules Cursor documents for a plugin repo:
 *
 *   - .cursor-plugin/marketplace.json exists, has a kebab-case name, an owner
 *     name, and a non-empty plugins array
 *   - every plugins[] entry resolves to a directory holding
 *     .cursor-plugin/plugin.json whose name matches the entry
 *   - rules/*.mdc, skills/<name>/SKILL.md, agents/*.md and commands/* carry the
 *     frontmatter keys Cursor requires
 *   - paths referenced from plugin.json (logo, hooks, mcpServers, ...) exist
 *   - MCP servers live in mcp.json, not some other filename
 *
 * Run from the repo root: node scripts/validate.mjs
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const errors = [];
const warnings = [];

// Cursor names plugins in kebab-case; periods are allowed for scoped-looking ids.
const PLUGIN_NAME = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
const MARKETPLACE_NAME = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const DOC_EXT = new Set([".md", ".mdc", ".markdown"]);

const exists = (p) => fs.access(p).then(() => true, () => false);

async function readJson(file, label) {
  let raw;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch {
    errors.push(`${label} is missing: ${path.relative(root, file)}`);
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    errors.push(`${label} is not valid JSON (${path.relative(root, file)}): ${err.message}`);
    return null;
  }
}

/** Minimal frontmatter reader — keys only, which is all the required-field check needs. */
function frontmatter(content) {
  const text = content.replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) return null;
  const fields = {};
  for (const line of text.slice(4, end).split("\n")) {
    const sep = line.indexOf(":");
    if (sep === -1 || line.trim().startsWith("#")) continue;
    fields[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }
  return fields;
}

async function filesUnder(dir) {
  const out = [];
  const stack = [dir];
  while (stack.length) {
    for (const entry of await fs.readdir(stack.pop(), { withFileTypes: true })) {
      const full = path.join(entry.parentPath ?? entry.path, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

async function checkFrontmatter(file, kind, required, plugin) {
  const fields = frontmatter(await fs.readFile(file, "utf8"));
  const rel = path.relative(root, file);
  if (!fields) {
    errors.push(`${plugin}: ${kind} is missing YAML frontmatter: ${rel}`);
    return;
  }
  for (const key of required) {
    if (!fields[key]) errors.push(`${plugin}: ${kind} is missing "${key}" in frontmatter: ${rel}`);
  }
}

async function checkComponents(dir, plugin) {
  const checks = [
    ["rules", (f) => DOC_EXT.has(path.extname(f).toLowerCase()), "rule", ["description"]],
    ["skills", (f) => path.basename(f) === "SKILL.md", "skill", ["name", "description"]],
    ["agents", (f) => DOC_EXT.has(path.extname(f).toLowerCase()), "agent", ["name", "description"]],
    ["commands", (f) => DOC_EXT.has(path.extname(f).toLowerCase()) || f.endsWith(".txt"), "command", ["name", "description"]],
  ];
  for (const [sub, matches, kind, required] of checks) {
    const componentDir = path.join(dir, sub);
    if (!(await exists(componentDir))) continue;
    for (const file of await filesUnder(componentDir)) {
      if (matches(file)) await checkFrontmatter(file, kind, required, plugin);
    }
  }

  // A skill Cursor cannot find is a skill that silently does nothing.
  const skillsDir = path.join(dir, "skills");
  if (await exists(skillsDir)) {
    for (const entry of await fs.readdir(skillsDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !(await exists(path.join(skillsDir, entry.name, "SKILL.md")))) {
        errors.push(`${plugin}: skills/${entry.name}/ has no SKILL.md`);
      }
    }
  }
}

/** Referenced paths must stay inside the plugin dir and actually exist. */
async function checkPath(dir, field, value, plugin) {
  if (value.startsWith("http://") || value.startsWith("https://")) return;
  const normalized = path.posix.normalize(value.replace(/\\/g, "/"));
  if (path.isAbsolute(value) || normalized.startsWith("../") || normalized === "..") {
    errors.push(`${plugin}: "${field}" path "${value}" must be relative and stay inside the plugin.`);
    return;
  }
  if (!(await exists(path.resolve(dir, value)))) {
    errors.push(`${plugin}: "${field}" references a missing path "${value}".`);
  }
}

function pathValues(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(pathValues);
  if (value && typeof value === "object") {
    return [value.path, value.file].filter((v) => typeof v === "string");
  }
  return [];
}

const marketplace = await readJson(path.join(root, ".cursor-plugin", "marketplace.json"), "Marketplace manifest");

if (marketplace) {
  if (!MARKETPLACE_NAME.test(marketplace.name ?? "")) {
    errors.push('Marketplace "name" must be lowercase kebab-case.');
  }
  if (!marketplace.owner?.name) {
    errors.push('Marketplace "owner.name" is required.');
  }
  if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) {
    errors.push('Marketplace "plugins" must be a non-empty array.');
  }

  const seen = new Set();
  for (const [i, entry] of (marketplace.plugins ?? []).entries()) {
    const label = `plugins[${i}]`;
    if (!PLUGIN_NAME.test(entry?.name ?? "")) {
      errors.push(`${label}.name must be lowercase kebab-case.`);
      continue;
    }
    if (seen.has(entry.name)) errors.push(`Duplicate plugin name: "${entry.name}"`);
    seen.add(entry.name);

    const dir = path.join(root, entry.source ?? "");
    if (!entry.source || !(await exists(dir))) {
      errors.push(`${label}.source does not resolve to a directory: "${entry.source}"`);
      continue;
    }

    const manifest = await readJson(path.join(dir, ".cursor-plugin", "plugin.json"), `${entry.name} plugin manifest`);
    if (!manifest) continue;

    if (manifest.name !== entry.name) {
      errors.push(`${entry.name}: plugin.json name "${manifest.name}" does not match the marketplace entry.`);
    }
    for (const field of ["logo", "rules", "skills", "agents", "commands", "hooks", "mcpServers"]) {
      for (const value of pathValues(manifest[field])) await checkPath(dir, field, value, entry.name);
    }

    await checkComponents(dir, entry.name);

    // Cursor only reads MCP servers from mcp.json — a near-miss filename is silent.
    for (const stray of ["mcp-servers.json", "mcp_config.json", ".mcp.json"]) {
      if (await exists(path.join(dir, stray))) {
        errors.push(`${entry.name}: MCP servers must live in mcp.json, found "${stray}".`);
      }
    }
    if (!(await exists(path.join(dir, "mcp.json")))) {
      warnings.push(`${entry.name}: no mcp.json (only needed when the plugin ships MCP servers).`);
    }
  }
}

for (const warning of warnings) console.log(`warn: ${warning}`);
if (errors.length) {
  console.error(`\nValidation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("Validation passed.");
