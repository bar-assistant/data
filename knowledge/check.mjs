// Validate the optional knowledge records against the v5 source data.
// Run from the repository root with Node.js 22 or later. No packages required.
import { deepStrictEqual, ok, equal } from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = path => JSON.parse(readFileSync(join(import.meta.dirname, path), "utf8"));
const keys = obj => Object.keys(obj).sort();
const languages = dir => readdirSync(join(import.meta.dirname, dir)).filter(name => name.endsWith(".json")).sort();
const failures = [];
const notes = {};
const chinese = { ingredients: read("ingredients.json"), cocktails: read("cocktails.json") };

function records(group, fields) {
    const dir = "../data/" + group;
    const index = {};
    for (const folder of readdirSync(join(import.meta.dirname, dir), { withFileTypes: true })) {
        if (!folder.isDirectory()) continue;
        const row = read(dir + "/" + folder.name + "/data.json");
        const id = row._id;
        equal(id, folder.name, "Catalog directory must match _id");
        const translation = chinese[group][id];
        ok(translation, group + "/" + id + " is missing");
        for (const field of ["name", "description", ...(group === "cocktails" ? ["instructions", "tip"] : ["uses", "storage"])]) {
            ok(typeof translation[field] === "string" && /\p{Script=Han}/u.test(translation[field]), id + "/" + field);
        }
        ok(["common", "editorial"].includes(translation.naming), id + "/naming");
        ok(Array.isArray(translation.aliases) && new Set(translation.aliases).size === translation.aliases.length, id + "/aliases");
        if (group === "cocktails") {
            const annotated = [];
            for (const line of row.ingredients) {
                ok(Object.hasOwn(chinese.ingredients, line._id), id + "/" + line._id);
                if (line.note) {
                    notes[line.note] = line.note;
                    annotated.push(line._id);
                }
            }
            deepStrictEqual(keys(translation.ingredient_notes), [...new Set(annotated)].sort(), id + "/ingredient_notes");
            // A garnish may be part of the steps even when the dedicated field is empty.
            if (row.garnish && row.garnish !== "N/A") ok(translation.garnish, id + "/garnish");
        } else {
            equal(typeof translation.strength_unverified, "boolean", id + "/strength_unverified");
            ok(translation.estimated_color === null || /^#[\da-f]{6}$/i.test(translation.estimated_color), id + "/estimated_color");
        }
        index[id] = Object.fromEntries(fields.filter(field => row[field]).map(field => [field, row[field]]));
    }
    deepStrictEqual(keys(index), keys(chinese[group]), group + " has stale IDs");
    return index;
}

const source = {
    notes,
    gear: Object.fromEntries(["glasses", "utensils"].flatMap((type) =>
        read("../data/base_" + type + ".json").map((item) => [item.name, item.description]),
    )),
    ingredients: records("ingredients", ["name", "description"]),
    cocktails: records("cocktails", ["description", "instructions", "garnish"]),
};
// This projection is used to recognize unedited starter text when a public
// menu does not expose IDs. A mismatch requires a translation review.
deepStrictEqual(read("translations/en-US.json"), source, "The English text changed. Review translations before updating the source projection.");
const gear = read("gear.json");
const techniques = read("techniques.json");
const tools = new Set(Object.values(gear.utensils).map(entry => entry.model));
for (const [name, technique] of Object.entries(techniques)) {
    for (const tool of technique.tools) ok(tools.has(tool), name + "/tools/" + tool);
    for (const id of technique.examples) ok(Object.hasOwn(source.cocktails, id), name + "/examples/" + id);
}
for (const [unit, value] of Object.entries(read("units.json"))) ok(Number.isFinite(value) && value > 0, unit);
const definitions = read("terms.json");
const terms = Object.fromEntries(
    ["tags", "units", "categories", "taste_descriptors", "origins", "taste_groups"].map((key) => [key, definitions[key]]),
);
terms.ingredients = Object.fromEntries(Object.entries(source.ingredients).map(([id, item]) => [id, item.name]));
const localizedFields = {
    notes,
    cocktails: source.cocktails,
    ingredients: Object.fromEntries(Object.entries(source.ingredients).map(([id, { description }]) => [id, description ? { description } : {}])),
};
const digits = (s) => (s.replace(/&(?:amp;)*#\d+;/g, " ").match(/\d+|[¼½¾⅓⅔⅛⅜⅝⅞]/gu) || []).join(",");
// A translated quantity can keep the same digits but acquire a different unit.
// Match explicit measures and their common inflections, not bare words like "cup".
const measures = [
    ["oz", /[\d¼½¾⅓⅔⅛⅜⅝⅞][\s-]*(?:fluid )?(?:oz|ounces?)\b/gi, /(?:\b|\d)(?:oz\b|ounce|onz|onc|(?:flüssigkeits?)?unz|(?:neste)?unss|uns\b|unc|unč)/giu],
    ["ml", /\d\s*(?:ml\b|millilit)/gi, /(?:\b|\d)(?:ml\b|mil{1,2}ilit)/gi],
    ["proof", /\d+[\s-]*proof\b/gi, /\d+[\s-]*proof/gi],
    ["lb", /\d\s*(?:lb|pound)s?\b/gi, /\b(?:lbs?\b|pounds?\b|libb?r|fun[ta]|pund|pond\b|pfund|pauna|livre)/giu],
    ["quart", /\d\s*quarts?\b/gi, /\b(?:quart|kvart|kwart)/gi],
    ["cup", /\d\s*cups?\b/gi, /(?<!\p{L})(?:cups?|tass|tazz|kop|szklan|kup[pi]|šalic|šál|hrn)/giu],
];
function checkUnits(source, text, path) {
    for (const [unit, pattern, translated] of measures) {
        const count = source.match(pattern)?.length ?? 0;
        if (count && (text.match(translated)?.length ?? 0) < count) failures.push(path + " check " + unit);
    }
}
function inspect(template, actual, path, checkNumbers = true) {
    if (typeof template === "string") {
        if (typeof actual !== "string" || !actual.trim()) failures.push(path + " missing text");
        else if (/\p{Script=Han}|\uFFFD/u.test(actual)) failures.push(path + " unexpected characters");
        else if (checkNumbers && digits(template) !== digits(actual)) failures.push(path + " numbers " + digits(template) + " → " + digits(actual));
        else if (checkNumbers) checkUnits(template, actual, path);
        return 1;
    }
    if (!actual || typeof actual !== "object" || Array.isArray(actual) !== Array.isArray(template)) {
        failures.push(path + " wrong shape");
        return 0;
    }
    for (const key of Object.keys(actual)) if (!Object.hasOwn(template, key)) failures.push(path + "/" + key + " obsolete entry");
    let count = 0;
    for (const [key, value] of Object.entries(template)) count += inspect(value, actual[key], path + "/" + key, checkNumbers);
    return count;
}
const locales = languages("translations").filter(file => file !== "en-US.json");
deepStrictEqual(languages("vocabulary"), locales, "A language is missing a matching vocabulary");
for (const file of locales) {
    inspect(terms, read("vocabulary/" + file), file + "/vocabulary", false);
    inspect(localizedFields, read("translations/" + file), file + "/translations");
}

console.log("Cocktails", keys(source.cocktails).length, "Ingredients", keys(source.ingredients).length,
    "Techniques", keys(techniques).length, "Languages", locales.length + 2);
for (const problem of failures) console.error(problem);
if (failures.length) process.exitCode = 1;
