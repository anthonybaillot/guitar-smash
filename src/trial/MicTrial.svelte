<!-- Temporary page for the microphone trial (R1-16, ADR-0008). -->
<script lang="ts">
  import { openMicrophone, type Microphone } from '../lib/audio/microphone';
  import { detectPitch, nearestNote } from '../lib/audio/pitch';
  import { HOP, PluckListener, quietThreshold, rms } from '../lib/audio/pluck-listener';
  import Choice from '../lib/components/Choice.svelte';
  import { pretty } from '../lib/music/theory';
  import { noteName, report, TARGETS, type Attempt, type Run } from './trial';

  const QUIET_SECONDS = 3;

  let phase = $state<'off' | 'check' | 'quiet' | 'play' | 'done'>('off');
  let tone = $state<'clean' | 'distorted'>('clean');
  let repeats = $state<1 | 3>(3);
  let error = $state('');
  let mic = $state.raw<Microphone | null>(null);
  let devices = $state.raw<MediaDeviceInfo[]>([]);

  let level = $state(0);
  let live = $state('-');
  let tooLoud = $state(false);
  let silent = $state('');
  let hint = $state('');
  let feedback = $state('');
  let attempts = $state.raw<Attempt[]>([]);
  let runs = $state.raw<Run[]>([]);
  let copied = $state('');

  const steps = $derived(TARGETS.flatMap((t) => Array.from({ length: repeats }, () => t)));
  const step = $derived(steps[attempts.length]);
  const results = $derived(report(runs));

  const recent = new Float32Array(2048);
  let quiet: Float32Array[] = [];
  let listener: PluckListener | null = null;
  let newListener: () => PluckListener;
  let background = { noise: 0, threshold: 0, quietNotes: 0 };

  function onhop(samples: Float32Array, transitMs: number) {
    const loudness = rms(samples);
    // From -60 dB to 0 dB, falling slowly so it can be read.
    level = Math.max(level * 0.9, Math.min(1, Math.max(0, 1 + Math.log10(loudness + 1e-9) / 3)));
    if (samples.some((s) => Math.abs(s) > 0.99)) tooLoud = true;

    if (phase === 'check') {
      recent.copyWithin(0, samples.length);
      recent.set(samples, recent.length - samples.length);
      const pitch = loudness > 0.0005 ? detectPitch(recent, mic?.sampleRate ?? 48000) : null;
      if (pitch && pitch.clarity > 0.9) live = pretty(noteName(nearestNote(pitch.frequency).midi));
    } else if (phase === 'quiet') {
      quiet.push(samples);
      if (quiet.length * HOP >= QUIET_SECONDS * mic!.sampleRate) startPlaying();
    } else if (phase === 'play' && listener && step) {
      const started = performance.now();
      const pluck = listener.push(samples);
      const overheadMs = transitMs + performance.now() - started;
      hint = { mute: 'Mute the strings', ready: 'Play now', hearing: 'Listening' }[listener.state];
      if (!pluck) return;
      const heard = pluck.first?.midi ?? null;
      feedback =
        `Heard ${pretty(noteName(heard))}.` +
        (heard === step.midi ? '' : ` Expected ${pretty(noteName(step.midi))}: check the fret.`);
      record({ target: step, pluck, overheadMs });
    }
  }

  $effect(() => {
    const current = mic;
    silent = '';
    if (!current) return;
    const timer = setInterval(() => {
      silent = current.hasSound() ? '' : current.diagnosis();
    }, 1500);
    return () => clearInterval(timer);
  });

  function startPlaying() {
    const rate = mic!.sampleRate;
    const { noise, threshold } = quietThreshold(quiet);
    newListener = () => new PluckListener(rate, threshold);
    const check = newListener();
    const quietNotes = quiet.map((hop) => check.push(hop)).filter((p) => p?.first).length;
    background = { noise, threshold, quietNotes };
    listener = newListener();
    phase = 'play';
  }

  function record(attempt: Attempt) {
    attempts = [...attempts, attempt];
    if (attempts.length < steps.length) return;
    finish();
  }

  function finish() {
    if (attempts.length)
      runs = [
        ...runs,
        {
          device: matchMedia('(pointer: coarse)').matches ? 'phone or tablet' : 'computer',
          tone,
          ...background,
          ignored: listener?.ignored ?? 0,
          sampleRate: mic!.sampleRate,
          settings: mic!.settings,
          attempts,
        },
      ];
    phase = 'done';
  }

  function beginRun() {
    attempts = [];
    quiet = [];
    feedback = '';
    copied = '';
    tooLoud = false;
    phase = 'quiet';
  }

  function notHeard() {
    feedback = 'Marked as not heard';
    const ignored = listener?.ignored ?? 0;
    record({ target: step!, pluck: null, overheadMs: 0 });
    listener = newListener();
    listener.ignored = ignored;
  }

  function redo() {
    attempts = attempts.slice(0, -1);
    feedback = 'Play that one again';
  }

  async function start(deviceId?: string) {
    error = '';
    mic?.stop();
    mic = null;
    try {
      mic = await openMicrophone(onhop, deviceId);
      devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      phase = 'check';
    } catch (e) {
      phase = 'off';
      const name = e instanceof Error ? e.name : '';
      error =
        name === 'NotAllowedError'
          ? 'The browser blocked the microphone. Allow it in the site settings next to the address bar, then try again. On Windows, also check Settings > Privacy & security > Microphone.'
          : name === 'NotFoundError'
            ? 'No microphone was found. Check it is plugged in, then try again.'
            : `The microphone could not be started: ${e instanceof Error ? e.message : e}`;
    }
  }

  function stop() {
    mic?.stop();
    mic = null;
    level = 0;
    phase = runs.length ? 'done' : 'off';
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(results);
      copied = 'Copied';
    } catch {
      copied = 'Select the text below and copy it';
    }
  }
</script>

<main>
  <h1>Microphone trial</h1>
  <p>
    Play some notes to find out how well the app can hear your guitar. Sound is analysed on this
    device. It is never recorded or sent anywhere.
  </p>

  {#if mic}
    <div class="listening">
      <strong>Microphone on</strong>
      <meter aria-label="Sound level" min="0" max="1" value={level}></meter>
      <button type="button" onclick={stop}>Turn off</button>
    </div>
    {#if silent}
      <div class="warning" role="alert">
        The microphone is on, but no sound is reaching the page.
        <button type="button" onclick={() => mic?.resume()}>Start sound</button>
        <p>If that does not help, send these details: {silent}</p>
      </div>
    {/if}
    {#if tooLoud}
      <p class="warning">Too loud at times. Turn the amp down or move the microphone back.</p>
    {/if}
  {/if}

  {#if phase === 'off'}
    <ol>
      <li>Tune your guitar.</li>
      <li>Put the microphone about 30 cm from the amp, at your usual practice volume.</li>
      <li>Turn the microphone on.</li>
    </ol>
    <button type="button" onclick={() => start()}>Turn on microphone</button>
    {#if error}<p class="warning" role="alert">{error}</p>{/if}
  {:else if phase === 'check'}
    <h2>Check it can hear you</h2>
    <p>Play a few notes. The bar above should move, and the note should appear here.</p>
    <p class="big">{live}</p>
    {#if devices.length > 1}
      <label>
        Microphone
        <select value={mic?.deviceId} onchange={(e) => start(e.currentTarget.value)}>
          {#each devices as device (device.deviceId)}
            <option value={device.deviceId}>{device.label || 'Unnamed microphone'}</option>
          {/each}
        </select>
      </label>
    {/if}
    <div class="controls">
      <Choice
        legend="Amp sound"
        options={[
          { value: 'clean', label: 'Clean' },
          { value: 'distorted', label: 'Distorted' },
        ]}
        value={tone}
        onchoose={(v) => (tone = v)}
      />
      <Choice
        legend="Length"
        options={[
          { value: 3, label: 'Full, 36 notes' },
          { value: 1, label: 'Quick, 12 notes' },
        ]}
        value={repeats}
        onchoose={(v) => (repeats = v)}
      />
    </div>
    <button type="button" onclick={beginRun}>Start trial</button>
  {:else if phase === 'quiet'}
    <h2>Keep quiet</h2>
    <p class="big">Mute the strings</p>
    <p>Measuring background noise for {QUIET_SECONDS} seconds, with the amp on.</p>
  {:else if phase === 'play' && step}
    <h2>Note {attempts.length + 1} of {steps.length}</h2>
    <p class="big">{step.where}</p>
    <p class="hint" class:ready={hint === 'Play now'}>{hint}</p>
    <p role="status">{feedback}</p>
    <p>Play the note once, let it ring for a second, then mute the strings.</p>
    <div class="row">
      <button type="button" onclick={notHeard}>It didn't hear me</button>
      <button type="button" onclick={redo} disabled={!attempts.length}>Redo last note</button>
      <button type="button" onclick={finish}>Finish early</button>
    </div>
  {:else if phase === 'done'}
    <h2>Results</h2>
    <div class="row">
      <button type="button" onclick={copy} disabled={!runs.length}>Copy results</button>
      <button type="button" onclick={() => (mic ? (phase = 'check') : start())}>Do another run</button>
      <span role="status">{copied}</span>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <pre role="region" aria-label="Results" tabindex="0">{results}</pre>
  {/if}
</main>

<style>
  main {
    max-width: 760px;
    padding-block: 20px;
  }
  h2 {
    margin: 24px 0 0;
  }
  .listening {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  meter {
    flex: 1;
    height: 24px;
  }
  .big {
    margin: 8px 0;
    font-size: clamp(30px, 6vw, 48px);
    font-weight: 800;
    line-height: 1.15;
  }
  .hint {
    width: fit-content;
    margin: 8px 0;
    padding: 8px 18px;
    border: 2px solid var(--line);
    border-radius: 10px;
    font-size: 24px;
    font-weight: 600;
  }
  .ready {
    border-color: var(--on);
    background: var(--on);
    color: var(--on-ink);
  }
  .warning {
    font-weight: 600;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  pre {
    padding: 14px;
    border-radius: 10px;
    background: var(--panel);
    font-size: 13px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
