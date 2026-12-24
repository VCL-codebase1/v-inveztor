import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const bundlePath = 'contracts/generated/openapi.json';
const bootstrapPath = 'contracts/governance/bootstrap-release.json';
const approvalPath = 'contracts/governance/compatibility-approvals.json';
const stagingPolicyBase = 'c68b28e49ce34edccb725ee732f54c2475da828a';
const stagingPolicyBranch = 'release/staging-policy-baseline';
const stagingPolicyPlan = 'docs/decisions/030-staging-closed-testing-compatibility.md';
// Approved one-time security baseline bump: patch CVE-2026-150246 in the staging
// runtime images using the exact fix already reviewed and merged on dev.
const stagingSecurityPatch = 'infrastructure/docker/prepare-node-runtime.sh';
const stagingSecurityRevision = '8a4f55e3c249eeeb380fb8b356b8a6a2819b775a';
const stagingPolicyPaths = new Set([
  approvalPath,
  stagingPolicyPlan,
  stagingSecurityPatch,
  '.github/workflows/ci.yml',
  'scripts/contract-gate.mjs',
  'infrastructure/hostinger/scripts/verify-staging-candidate.sh',
]);
const initialPolicyRevision = 'a6ba88cdb40ceefa17553ffcdcb200a8686718d2';
const pristineRevisions = new Set([
  initialPolicyRevision,
  'fb05a99159dfe3d932e93f2505289f891dc55b35',
]);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const readGitFile = (sha, path) => {
  assert.match(sha, /^[a-f0-9]{40}$/);
  return execFileSync('git', ['show', `${sha}:${path}`], { maxBuffer: 16 * 1024 * 1024 });
};

function verifyStagingPolicyChange(base, candidate) {
  assert.equal(base, stagingPolicyBase, 'Unexpected base for the staging policy change');
  const paths = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', base, 'HEAD'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);
  assert.ok(
    paths.includes(approvalPath) &&
      paths.includes(stagingPolicyPlan) &&
      paths.includes(stagingSecurityPatch) &&
      paths.every((path) => stagingPolicyPaths.has(path)),
    'Staging policy changes may only install the approved record, plan, runtime security patch, and workflow wiring',
  );
  assert.deepEqual(
    readFileSync(stagingSecurityPatch),
    readGitFile(stagingSecurityRevision, stagingSecurityPatch),
    'Staging policy runtime security patch must match the approved dev fix byte-for-byte',
  );
  const baselineBundle = readGitFile(base, bundlePath);
  assert.deepEqual(
    readFileSync(candidate),
    baselineBundle,
    'Staging policy bundle must be unchanged',
  );
  assert.deepEqual(
    readJson(approvalPath),
    [
      ...JSON.parse(readGitFile(base, approvalPath)),
      {
        target: 'staging',
        baseBundleSha256: digest(baselineBundle),
        candidateBundleSha256: '0c5fc63c24f2dc9ce64a792d6b9bcbec42451bca1437e549a1df13d333c9bdd8',
        plan: stagingPolicyPlan,
      },
    ],
    'Unexpected staging compatibility record',
  );
}

function githubPages(path) {
  return JSON.parse(
    execFileSync('gh', ['api', '--paginate', '--slurp', path], {
      encoding: 'utf8',
    }),
  ).flat();
}

function productionBaseline(repository) {
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  const endpoint = `repos/${repository}/deployments`;
  const deployments = githubPages(`${endpoint}?environment=production&per_page=100`);
  let latest;
  for (const deployment of deployments) {
    const [status] = githubPages(`${endpoint}/${deployment.id}/statuses?per_page=100`);
    if (status?.state !== 'success' || status.environment !== 'production') continue;
    if (!latest || status.id > latest.statusId) {
      latest = {
        sha: deployment.sha,
        statusId: status.id,
        label: `production deployment #${deployment.id}`,
      };
    }
  }
  if (latest) return latest;
  assert.equal(
    deployments.length,
    0,
    'Production deployments exist without a current successful baseline',
  );
  return null;
}

function verifyStagedRelease(repository, sha) {
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  assert.match(sha, /^[a-f0-9]{40}$/);
  const tree = (revision) =>
    execFileSync('git', ['rev-parse', `${revision}^{tree}`], { encoding: 'utf8' }).trim();
  assert.equal(tree('HEAD'), tree(sha), 'The proposed release tree differs from staging');

  const endpoint = `repos/${repository}/deployments`;
  const [deployment] = githubPages(
    `${endpoint}?environment=staging&ref=staging&sha=${sha}&per_page=100`,
  );
  assert.equal(deployment?.sha, sha, 'The exact staging revision must have a deployment record');
  const [status] = githubPages(`${endpoint}/${deployment.id}/statuses?per_page=100`);
  assert.equal(status?.environment, 'staging', 'Unexpected staging deployment environment');
  assert.equal(
    status?.state,
    'success',
    'The exact staging deployment must pass its health checks',
  );
}

function compare(base, candidate, output, label, target, approvals, policyRevision, expected) {
  const bytes = readGitFile(base, bundlePath);
  const before = JSON.parse(bytes);
  const after = readJson(candidate);
  const baseDigest = digest(bytes);
  const candidateDigest = digest(readFileSync(candidate));
  if (expected) {
    assert.equal(before.info.version, expected.version, 'Initial baseline version mismatch');
    assert.equal(baseDigest, expected.bundleSha256, 'Initial baseline digest mismatch');
  }
  mkdirSync(output, { recursive: true });
  const snapshot = join(output, 'baseline.json');
  writeFileSync(snapshot, bytes);
  const args = [snapshot, candidate, '--allow-external-refs=false', '--include-path-params'];
  const run = (command, format) =>
    execFileSync('oasdiff', [command, ...args, '--format', format], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      cwd: output,
    });
  // Absolute paths let oasdiff run outside the checkout, without loading a PR's implicit config.
  const changelog = run('changelog', 'markdown').trim();
  const diff = run('diff', 'json');
  const endpointDiff = run('diff', 'markdown').trim();
  const breaking = JSON.parse(run('breaking', 'json'));
  assert.ok(Array.isArray(breaking), 'Unexpected oasdiff breaking result');
  // Integration approvals must be committed before the change. Their baseline bundle can
  // stay identical while the approval itself creates a new protected branch commit.
  const approval = approvals.find(
    (entry) =>
      entry.target === target &&
      entry.candidateBundleSha256 === candidateDigest &&
      (target === 'main' ? entry.baseCommit === base : entry.baseBundleSha256 === baseDigest),
  );
  if (breaking.length && approval) {
    assert.match(approval.plan, /^docs\/decisions\/[a-z0-9-]+\.md$/);
    assert.ok(
      readGitFile(policyRevision, approval.plan).toString().trim(),
      'Missing migration plan',
    );
  }
  const result =
    breaking.length === 0
      ? 'Backward-compatible'
      : approval
        ? 'Breaking changes covered by a previously approved migration plan'
        : 'Blocked by unapproved breaking changes';
  const report = [
    '## API contract compatibility',
    '',
    `- Result: **${result}**`,
    `- Baseline: ${label} at \`${base}\` (version \`${before.info.version}\`)`,
    `- Baseline bundle SHA-256: \`${baseDigest}\``,
    `- Candidate version: \`${after.info.version}\``,
    `- Candidate bundle SHA-256: \`${candidateDigest}\``,
    ...(breaking.length && approval ? [`- Approved migration plan: \`${approval.plan}\``] : []),
    '',
    endpointDiff,
    '',
    changelog || 'No operation changes detected.',
    '',
    'The structural diff in the workflow artifact includes component-level changes.',
    '',
  ].join('\n');
  writeFileSync(join(output, 'contract-report.md'), report);
  writeFileSync(join(output, 'structural-diff.json'), diff);
  writeFileSync(join(output, 'breaking-changes.json'), JSON.stringify(breaking, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      report.length > 100_000
        ? `${report.slice(0, 100_000)}\n\nSee the artifact for the complete report.\n`
        : report,
    );
  }
  console.log(result);
  if (breaking.length && !approval) process.exitCode = 1;
}

const [output, candidate, localBase, localTarget = 'dev'] = process.argv.slice(2);
assert.ok(
  output?.startsWith('/') && candidate?.startsWith('/'),
  'Use absolute report and candidate paths',
);
let target = localTarget;
let base = localBase;
let label = 'target branch';
let expected;
let policyRevision = localBase;
let deployStaging = false;

if (process.env.GITHUB_EVENT_PATH) {
  const event = readJson(process.env.GITHUB_EVENT_PATH);
  const pr = event.pull_request;
  target = pr?.base.ref ?? process.env.GITHUB_REF_NAME;
  assert.ok(['dev', 'staging', 'main'].includes(target), 'Unexpected contract gate branch');
  policyRevision = pr?.base.sha ?? event.before;
  if (pr && target !== 'dev') {
    const source = target === 'staging' ? 'dev' : 'staging';
    const stagingPolicy = target === 'staging' && pr.head.ref === stagingPolicyBranch;
    assert.ok(
      (pr.head.ref === source || stagingPolicy) &&
        pr.head.repo.full_name === pr.base.repo.full_name,
      `PRs into ${target} must originate from this repository’s ${source} branch or approved policy branch`,
    );
    if (stagingPolicy) verifyStagingPolicyChange(policyRevision, candidate);
    if (target === 'main') verifyStagedRelease(process.env.GITHUB_REPOSITORY, pr.head.sha);
  }
  if (!policyRevision || /^0+$/.test(policyRevision)) {
    policyRevision = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], {
      encoding: 'utf8',
    }).trim();
  }
  if (!pr && target === 'staging') {
    const policyOnly =
      policyRevision === stagingPolicyBase &&
      execFileSync('git', ['diff', '--name-only', policyRevision, 'HEAD', '--', approvalPath], {
        encoding: 'utf8',
      }).trim() === approvalPath;
    if (policyOnly) verifyStagingPolicyChange(policyRevision, candidate);
    deployStaging = !policyOnly;
  }
  base = policyRevision;
  if (target === 'main') {
    const production = productionBaseline(process.env.GITHUB_REPOSITORY);
    if (production) {
      assert.match(production.sha, /^[a-f0-9]{40}$/);
      execFileSync('git', ['merge-base', '--is-ancestor', production.sha, 'HEAD']);
      base = production.sha;
      label = production.label;
    } else {
      expected = pristineRevisions.has(policyRevision)
        ? {
            commit: initialPolicyRevision,
            version: '1.0.0',
            bundleSha256: 'c4d1ba473b85e9d22a45acfe5fe4fe2ea0201fded760ff0d7b90a1f7be9946e9',
          }
        : JSON.parse(readGitFile(policyRevision, bootstrapPath));
      base = expected.commit;
      label = 'approved pre-production baseline (no production deployment)';
    }
  }
}

assert.ok(base && policyRevision, 'Specify a baseline Git revision');
const approvals = pristineRevisions.has(policyRevision)
  ? []
  : JSON.parse(readGitFile(policyRevision, approvalPath));
assert.ok(Array.isArray(approvals), 'Compatibility approvals must be a list');
compare(base, candidate, output, label, target, approvals, policyRevision, expected);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `deploy_staging=${deployStaging}\n`);
}
