import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { mainThreadExperiment } from '../src/content/experiments/main-thread.ts';

const args = process.argv.slice(2);
const option = (key) => args[args.indexOf(key) + 1];
const output = args.includes('--output') ? option('--output') : null;
const baseURL = args.includes('--url') ? option('--url') : 'http://127.0.0.1:3100';
if (!output) throw new Error(`Usage: node scripts/collect-baseline.mjs --output results/main-thread/${mainThreadExperiment.experimentVersion}/<baselineId> [--url http://127.0.0.1:3100]`);
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim()) throw new Error('Commit source changes before collecting a baseline.');
await mkdir(path.dirname(output), { recursive: true });
await mkdir(output, { recursive: false });
const startedAt = new Date().toISOString();
const os = execFileSync('sw_vers', ['-productVersion'], { encoding: 'utf8' }).trim();
const model = execFileSync('sysctl', ['-n', 'hw.model'], { encoding: 'utf8' }).trim();
const memory = Number(execFileSync('sysctl', ['-n', 'hw.memsize'], { encoding: 'utf8' }).trim());
const cpu = execFileSync('sysctl', ['-n', 'hw.ncpu'], { encoding: 'utf8' }).trim();
const browser = await chromium.launch({ headless: true });
const manifest = {
  baselineId: path.basename(output), experimentId: mainThreadExperiment.experimentId, experimentVersion: mainThreadExperiment.experimentVersion, sourceCommit: commit,
  startedAt, browserVersion: browser.version(), mode: 'headless Chromium via Playwright',
  powerSource: execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8' }).split('\n')[0],
  device: { model, architecture: process.arch, memoryBytes: memory, logicalCpus: Number(cpu), os: `macOS ${os}` },
  conditions: { seed: 42, counts: [10000, 100000, 1000000], warmupsPerTarget: 1, measurementsPerTarget: 10, cpuThrottlingRate: 1, reducedMotion: false, devToolsUI: 'closed' },
  limitations: ['Automation is attached. This is one local device, not a browser/device ranking.', 'Other desktop apps and OS background load are not controlled.', 'Main-thread frame probe is enabled; no input latency number is measured.', 'Worker cold means new Worker creation, not an empty browser HTTP cache.', 'Diagnostic trace is a separate run and excluded from primary summaries.'],
  runs: [],
};
const save = (name, value) => writeFile(path.join(output, name), JSON.stringify(value, null, 2) + '\n');
await save('manifest.json', manifest);
try {
  for (const count of [...manifest.conditions.counts, 'trace-1000000']) {
    const traced = typeof count === 'string';
    const size = traced ? 1000000 : count;
    console.log(`Collecting ${count}: 4 targets × (1 warmup + 10 measurements)`);
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.goto(`${baseURL}/experiments/main-thread?count=${size}&seed=42&sort=timestamp&direction=desc`);
    if (size === 1000000) await page.getByRole('button', { name: '100만 건 준비 시작' }).click();
    await page.getByRole('status').filter({ hasText: '데이터 준비 완료' }).waitFor({ timeout: 60000 });
    await page.getByText('측정 환경 설정', { exact: false }).click();
    await page.getByLabel('전략별 측정 횟수', { exact: true }).selectOption('10');
    await page.getByLabel('기기 설명', { exact: true }).fill(`${model}; ${process.arch}; ${memory / 1024 ** 3} GiB; ${cpu} logical CPUs; desktop background load not controlled`);
    await page.getByLabel('운영체제', { exact: true }).fill(`macOS ${os}`);
    await page.getByLabel('Throttling 조건', { exact: true }).fill('CDP CPU rate 1; no network emulation');
    await page.getByLabel('DevTools 상태', { exact: true }).selectOption('closed');
    await page.getByLabel('캐시 조건', { exact: true }).fill(`new context per scale; bundles loaded before measure; Worker asset cache may warm after warmup; tracing ${traced ? 'enabled' : 'disabled'}`);
    if (traced) await session.send('Tracing.start', { categories: 'toplevel,devtools.timeline,blink.user_timing', transferMode: 'ReturnAsStream' });
    await page.getByRole('button', { name: '네 조건 비교 실행' }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="run-record"]') !== null, null, { timeout: 180000, polling: 1000 });
    const record = JSON.parse(await page.getByTestId('run-record').textContent());
    await save(`${count}.json`, record);
    if (record.buildCommit.value !== commit) throw new Error(`Build commit mismatch: expected ${commit}, got ${record.buildCommit.value}. Rebuild the clean source first.`);
    if (record.experimentVersion !== manifest.experimentVersion) throw new Error('Experiment version mismatch. Rebuild the clean source first.');
    if (record.status !== 'completed' || record.samples.length !== 44 || record.samples.some((s) => s.status !== 'completed' || !s.resultMatches || s.contaminationReasons.length)) throw new Error(`Invalid ${count} run: preserve this attempt and start a separate baseline after investigating.`);
    for (const target of record.conditions.targets) {
      const valid = record.samples.filter((s) => s.phase === 'measurement' && s.strategy === target.strategy && s.workerMode === target.workerMode);
      if (valid.length !== 10) throw new Error('Expected ten measurements for every target.');
    }
    const downloadEvent = page.waitForEvent('download');
    await page.getByRole('button', { name: 'CSV 다운로드', exact: true }).click();
    await (await downloadEvent).saveAs(path.join(output, `${count}.csv`));
    if (traced) {
      const complete = new Promise((resolve) => session.once('Tracing.tracingComplete', resolve));
      await session.send('Tracing.end');
      const { stream } = await complete;
      if (!stream) throw new Error('Missing trace stream');
      let trace = '';
      for (;;) { const chunk = await session.send('IO.read', { handle: stream }); trace += chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString() : chunk.data; if (chunk.eof) break; }
      await session.send('IO.close', { handle: stream });
      await writeFile(path.join(output, 'trace-1000000.chrome.json.gz'), gzipSync(trace));
    }
    manifest.runs.push({ name: String(count), runId: record.runId, count: size, traced, status: record.status });
    await save('manifest.json', manifest);
    console.log(`Saved ${count}: 40 valid measurements; no contaminated samples`);
    await session.detach(); await context.close();
  }
  manifest.completedAt = new Date().toISOString();
  await save('manifest.json', manifest);
} finally { await browser.close(); }
