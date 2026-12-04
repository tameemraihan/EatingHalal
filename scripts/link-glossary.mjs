import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const glossary = path.join(root, "docs/Glossary.md");
const terms = new Map([
  ["CI/CD", "cicd"],
  ["HTTPS", "https"],
  ["HTTP", "http"],
  ["UUID", "uuid"],
  ["CRUD", "crud"],
  ["CSRF", "csrf"],
  ["HEIC", "heic"],
  ["HEIF", "heif"],
  ["JPEG", "jpeg"],
  ["JSON", "json"],
  ["HTML", "html"],
  ["JDBC", "jdbc"],
  ["JDK", "jdk"],
  ["JPA", "jpa"],
  ["JAR", "jar"],
  ["REST", "rest"],
  ["OCR", "ocr"],
  ["CPU", "cpu"],
  ["MVC", "mvc"],
  ["DTO", "dto"],
  ["EER", "eer"],
  ["FAQ", "faq"],
  ["SAD", "sad"],
  ["SRS", "srs"],
  ["UCD", "ucd"],
  ["UML", "uml"],
  ["RUP", "rup"],
  ["SCP", "scp"],
  ["SSH", "ssh"],
  ["CLI", "cli"],
  ["CRC", "crc"],
  ["PNG", "png"],
  ["API", "api"],
  ["URL", "url"],
  ["IDE", "ide"],
  ["VM", "vm"],
  ["UI", "ui"],
  ["UC", "uc"],
  ["AI", "ai"],
  ["ID", "id"],
  ["MB", "mb"],
  ["N/A", "na"],
  ["n/a", "na"],
  ["TBD", "tbd"],
  ["tbd", "tbd"],
]);

const pluralTerms = new Set(["API", "DTO", "ID", "URL", "UUID", "VM"]);
const protectedMarkdown = /(`[^`]*`|!?\[[^\]]*\]\([^)]*\)|<[^>]+>|https?:\/\/\S+)/g;
const escapedTerms = [...terms.keys()]
  .sort((left, right) => right.length - left.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const termPattern = new RegExp(
  `(?<![A-Za-z0-9])(${escapedTerms.join("|")})(s)?(?![A-Za-z0-9])`,
  "g",
);

function linkTerms(text, target) {
  return text.replace(termPattern, (match, term, plural = "") => {
    if (plural && !pluralTerms.has(term)) return match;
    const anchor = terms.get(term);
    if (!anchor) return match;
    return `[${term}${plural}](${target}#${anchor})`;
  });
}

function updateMarkdown(source, target) {
  let inFence = false;
  return source
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;

      let result = "";
      let cursor = 0;
      for (const match of line.matchAll(protectedMarkdown)) {
        result += linkTerms(line.slice(cursor, match.index), target);
        result += match[0];
        cursor = match.index + match[0].length;
      }
      result += linkTerms(line.slice(cursor), target);
      return result;
    })
    .join("\n");
}

async function markdownFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await markdownFiles(entryPath)));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
  }
  return files;
}

const files = [path.join(root, "README.md"), ...(await markdownFiles(path.join(root, "docs")))];

for (const file of files) {
  if (file === glossary) continue;
  const relativeTarget = path.relative(path.dirname(file), glossary).split(path.sep).join("/");
  const source = await readFile(file, "utf8");
  const updated = updateMarkdown(source, relativeTarget);
  if (updated !== source) await writeFile(file, updated);
}
