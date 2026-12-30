<!-- Temporary page for recording real guitar notes, to test note detection (R3-03). -->
<script lang="ts">
  import { openMicrophone, type Microphone } from '../lib/audio/microphone';
  import { NoteTracker } from '../lib/audio/note-tracker';
  import Choice from '../lib/components/Choice.svelte';
  import { toWav } from './wav';

  const MAX_SECONDS = 60;
  const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const PLANS = {
    'low-e': 'Low E string, open to fret 12',
    'a-string': 'A string, open to fret 12',
    'open-strings': 'Open strings, low to high',
  } as const;
  type Plan = keyof typeof PLANS;

  const nameOf = (midi: number) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
  const device = /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'computer';

  let mic = $state.raw<Microphone | null>(null);
  let error = $state('');
  let plan = $state<Plan>('low-e');
  let current = $state<number | null>(null);
  let recording = $state(false);
  let seconds = $state(0);
  let heard = $state.raw<{ midi: number; at: number }[]>([]);
  let file = $state.raw<File | null>(null);
  let saved = $state('');

  let tracker: NoteTracker | null = null;
  let pieces: Float32Array[] = [];
  let length = 0;

  async function start() {
    error = '';
    try {
      mic = await openMicrophone(hear);
      tracker = new NoteTracker(mic.sampleRate);
    } catch (e) {
      error = `The microphone could not start (${e instanceof Error ? e.name : 'unknown'}). Allow it, then try again.`;
    }
  }

  function hear(samples: Float32Array) {
    if (!tracker || !mic) return;
    const note = tracker.push(samples);
    const midi = note?.midi ?? null;
    if (midi !== current) {
      current = midi;
      if (recording && midi !== null) heard = [...heard, { midi, at: length / mic.sampleRate }];
    }
    if (!recording) return;
    pieces.push(samples.slice());
    length += samples.length;
    seconds = Math.floor(length / mic.sampleRate);
    if (seconds >= MAX_SECONDS) stop();
  }

  function record() {
    pieces = [];
    length = 0;
    seconds = 0;
    heard = [];
    file = null;
    saved = '';
    recording = true;
  }

  function stop() {
    if (!recording || !mic) return;
    recording = false;
    const all = new Float32Array(length);
    let at = 0;
    for (const piece of pieces) {
      all.set(piece, at);
      at += piece.length;
    }
    pieces = [];
    const comment = [
      `Played: ${PLANS[plan]}`,
      `Heard: ${heard.map((h) => `${nameOf(h.midi)} at ${h.at.toFixed(2)} s`).join(', ')}`,
      `Device: ${navigator.userAgent}`,
      `Microphone: ${JSON.stringify(mic.settings)}`,
    ].join('\n');
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    file = new File([toWav(all, mic.sampleRate, comment)], `fretmode-${plan}-${device}-${stamp}.wav`, {
      type: 'audio/wav',
    });
  }

  function save() {
    if (!file) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    saved = `Saved as ${file.name}.`;
  }

  const canShare = $derived(file !== null && navigator.canShare?.({ files: [file] }) === true);

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: file.name });
      saved = 'Shared.';
    } catch {
      // Cancelled.
    }
  }
</script>

<main>
  <h1>Record notes for testing</h1>
  <p>
    Fretmode sometimes names notes on the low E string an octave too high. Record yourself playing
    them, so the detection can be fixed and tested with your guitar.
  </p>
  <p>
    Nothing is sent anywhere. The recording stays on this device until you save or share it.
  </p>

  {#if !mic}
    <button type="button" class="primary" onclick={start}>Turn on microphone</button>
  {:else}
    <p class="big" aria-live="off">{current === null ? '–' : nameOf(current)}</p>

    <Choice
      legend="What will you play?"
      options={Object.entries(PLANS).map(([value, label]) => ({ value: value as Plan, label }))}
      value={plan}
      onchoose={(value) => (plan = value)}
    />
    <p>
      Play one note at a time, about a second apart, letting each ring. Use your usual amp setting, and
      keep the phone or microphone where you normally would.
    </p>

    {#if recording}
      <button type="button" class="primary" onclick={stop}>Stop recording ({seconds} s)</button>
    {:else}
      <button type="button" class="primary" onclick={record}>Start recording</button>
    {/if}

    {#if heard.length}
      <h2>Heard</h2>
      <p class="heard">{heard.map((h) => nameOf(h.midi)).join(' ')}</p>
    {/if}

    {#if file}
      <div class="row">
        <button type="button" onclick={save}>Save recording</button>
        {#if canShare}<button type="button" onclick={share}>Share recording</button>{/if}
      </div>
      <p role="status">{saved || `Ready: ${(file.size / 1e6).toFixed(1)} MB.`}</p>
    {/if}
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</main>

<style>
  main {
    max-width: 760px;
    padding-block: 20px;
  }
  h2 {
    margin: 20px 0 0;
  }
  .big {
    margin: 8px 0;
    font-size: clamp(40px, 10vw, 64px);
    font-weight: 800;
  }
  .heard {
    font-size: 20px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
</style>
