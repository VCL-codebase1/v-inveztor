import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const reports = process.argv.slice(2);
assert.ok(reports.length > 0, 'Expected at least one CodeQL SARIF report');

let blocked = 0;
for (const file of reports) {
  const { runs } = JSON.parse(readFileSync(file, 'utf8'));
  assert.ok(Array.isArray(runs) && runs.length > 0, `No analysis runs in ${file}`);
  for (const run of runs) {
    assert.equal(run.tool.driver.name, 'CodeQL');
    for (const result of run.results ?? []) {
      const extensionIndex = result.rule?.toolComponent?.index;
      const component =
        extensionIndex === undefined || extensionIndex === -1
          ? run.tool.driver
          : run.tool.extensions?.[extensionIndex];
      const rule = component?.rules?.find(({ id }) => id === result.ruleId);
      assert.ok(rule, `Missing CodeQL rule metadata for ${result.ruleId}`);
      const severity = Number(rule.properties?.['security-severity'] ?? 0);
      assert.ok(Number.isFinite(severity), `Invalid CodeQL severity for ${result.ruleId}`);
      if (severity >= 7) {
        const location = result.locations?.[0]?.physicalLocation;
        console.error(
          `${result.ruleId} (${severity}) at ${location?.artifactLocation?.uri ?? 'unknown'}:${location?.region?.startLine ?? '?'}`,
        );
        blocked++;
      }
    }
  }
}

console.log(`CodeQL reported ${blocked} findings with security severity 7.0 or higher.`);
if (blocked > 0) process.exitCode = 1;
