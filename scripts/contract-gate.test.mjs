import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const gate = fileURLToPath(new URL('./contract-gate.mjs', import.meta.url));
const bundle = 'contracts/generated/openapi.json';
const approvals = 'contracts/governance/compatibility-approvals.json';
const bootstrap = 'contracts/governance/bootstrap-release.json';
const plan = 'docs/decisions/test-migration-plan.md';
const digest = (content) => createHash('sha256').update(content).digest('hex');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'contract-approval-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const directory of ['contracts/generated', 'contracts/governance', 'docs/decisions', 'bin'])
    mkdirSync(join(root, directory), { recursive: true });

  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Contract Test',
        '-c',
        'user.email=contract-test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: root, encoding: 'utf8' },
    ).trim();
  const write = (path, data) => writeFileSync(join(root, path), JSON.stringify(data));
  const commit = (message) => {
    git('add', 'contracts', 'docs');
    git('commit', '-qm', message);
    return git('rev-parse', 'HEAD');
  };

  git('init', '-q');
  const baseline = { info: { version: '1.0.0' } };
  const candidate = { info: { version: '1.0.1' } };
  write(bundle, baseline);
  write(approvals, []);
  write('candidate.json', candidate);
  writeFileSync(join(root, plan), 'Reviewed migration plan\n');
  const baseCommit = commit('Record the original contract');

  // The gate owns approval enforcement. The fixture supplies one breaking-change finding.
  writeFileSync(
    join(root, 'bin/oasdiff'),
    '#!/bin/sh\ncase "$1" in breaking) echo \'[{"id":"breaking-change"}]\';; diff) echo \'{}\';; esac\n',
    { mode: 0o755 },
  );
  writeFileSync(join(root, 'bin/gh'), '#!/bin/sh\necho "[]"\n', { mode: 0o755 });

  const run = (base, target, event = '') =>
    spawnSync(
      process.execPath,
      [gate, join(root, 'report'), join(root, 'candidate.json'), base, target],
      {
        cwd: root,
        env: {
          ...process.env,
          PATH: `${join(root, 'bin')}:${process.env.PATH}`,
          GITHUB_EVENT_PATH: event,
          GITHUB_REF_NAME: target,
          GITHUB_REPOSITORY: 'example/contracts',
          GITHUB_STEP_SUMMARY: '',
        },
        encoding: 'utf8',
      },
    );
  return {
    baseCommit,
    baseline,
    candidate,
    commit,
    write,
    run,
    baseBundleSha256: digest(JSON.stringify(baseline)),
    candidateBundleSha256: digest(JSON.stringify(candidate)),
    eventPath: join(root, 'event.json'),
  };
}

function expectResult(result, status, message) {
  assert.equal(result.status, status, result.stderr);
  assert.match(result.stdout, message);
}

test('integration approvals match the protected base bundle, candidate, and target', (t) => {
  const repo = fixture(t);
  const approval = {
    target: 'dev',
    baseBundleSha256: repo.baseBundleSha256,
    candidateBundleSha256: repo.candidateBundleSha256,
    plan,
  };
  const allowed = /covered by a previously approved migration plan/;
  const blocked = /Blocked by unapproved breaking changes/;

  repo.write(approvals, [approval]);
  expectResult(repo.run(repo.baseCommit, 'dev'), 1, blocked);
  const policy = repo.commit('Land the policy with the original bundle');
  expectResult(repo.run(policy, 'dev'), 0, allowed);
  expectResult(repo.run(policy, 'staging'), 1, blocked);

  repo.write(approvals, [approval, { ...approval, target: 'staging' }]);
  const stagingPolicy = repo.commit('Add a separate staging approval');
  expectResult(repo.run(stagingPolicy, 'staging'), 0, allowed);

  repo.write('candidate.json', { ...repo.candidate, changed: true });
  expectResult(repo.run(policy, 'dev'), 1, blocked);
  repo.write('candidate.json', repo.candidate);
  repo.write(bundle, { ...repo.baseline, changed: true });
  expectResult(repo.run(repo.commit('Change the baseline bundle'), 'dev'), 1, blocked);
});

test('production approvals require the exact deployed or pinned commit', (t) => {
  const repo = fixture(t);
  repo.write(bootstrap, {
    commit: repo.baseCommit,
    version: repo.baseline.info.version,
    bundleSha256: repo.baseBundleSha256,
  });
  const approval = {
    target: 'main',
    candidateBundleSha256: repo.candidateBundleSha256,
    plan,
  };
  repo.write(approvals, [{ ...approval, baseBundleSha256: repo.baseBundleSha256 }]);
  const unpinned = repo.commit('Record only the bundle digest for production');
  repo.write('event.json', { before: unpinned });
  expectResult(
    repo.run(unpinned, 'main', repo.eventPath),
    1,
    /Blocked by unapproved breaking changes/,
  );

  repo.write(approvals, [{ ...approval, baseCommit: repo.baseCommit }]);
  const pinned = repo.commit('Record the exact production baseline commit');
  repo.write('event.json', { before: pinned });
  expectResult(
    repo.run(pinned, 'main', repo.eventPath),
    0,
    /covered by a previously approved migration plan/,
  );
});
