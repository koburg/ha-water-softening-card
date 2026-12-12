function nextVersion(pages, commit) {
  if (!Array.isArray(pages) || !pages.every(Array.isArray) || !commit) {
    throw new Error("Expected release pages and a commit SHA");
  }

  const releases = pages.flat().filter((release) => !release.draft && !release.prerelease);
  if (releases.some((release) => release.target_commitish === commit)) {
    return null;
  }

  const versions = releases.map((release) => {
    const match = /^v?(\d+)\.(\d)\.0$/.exec(release.tag_name);
    if (!match) {
      throw new Error(`Unsupported published release version: ${release.tag_name}`);
    }
    return [Number(match[1]), Number(match[2])];
  });
  versions.sort((a, b) => b[0] - a[0] || b[1] - a[1]);

  if (versions.length === 0) return "1.0.0";
  const [major, minor] = versions[0];
  return minor === 9 ? `${major + 1}.0.0` : `${major}.${minor + 1}.0`;
}

if (require.main === module) {
  const { readFileSync } = require("node:fs");
  const version = nextVersion(JSON.parse(readFileSync(0, "utf8")), process.argv[2]);
  if (version) console.log(version);
}

module.exports = { nextVersion };
