<!-- Temporary page for comparing guitar sounds (R3-01, ADR-0015). -->
<script lang="ts">
  import { GuitarSound, type Amp, type Voice } from '../lib/audio/guitar-sound';
  import Choice from '../lib/components/Choice.svelte';
  import { lengthOf, PIECES, type Piece } from './pieces';

  const BPM = 120;
  const GAP = 1.2;
  /** How long to wait for the browser to start sound before saying so. */
  const START_MS = 1500;
  const NAMES: Record<Voice, string> = { recorded: 'recorded guitar', generated: 'generated guitar' };

  const sound = new GuitarSound();
  let guitar = $state<Voice | 'both'>('recorded');
  let amp = $state<Amp>('clean');
  let volume = $state(80);
  let status = $state('');
  let error = $state('');
  let details = $state('');
  let playing = $state<string | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];

  function stop() {
    sound.stopAll();
    timers.forEach(clearTimeout);
    timers = [];
    playing = null;
    status = 'Stopped.';
  }

  async function play(piece: Piece) {
    stop();
    error = '';
    const voices: Voice[] = guitar === 'both' ? ['recorded', 'generated'] : [guitar];
    sound.voice = voices[0]!;
    sound.start();
    if (voices.includes('recorded') && !sound.loaded) {
      status = 'Downloading the recorded notes…';
      try {
        await sound.load();
      } catch {
        error = "Couldn't download the recorded notes. Check the connection, then try again.";
        status = '';
        details = sound.describe();
        return;
      }
    }
    playing = piece.id;
    const seconds = lengthOf(piece, BPM);
    let start = sound.now() + 0.1;
    for (const voice of voices) {
      sound.voice = voice;
      for (const note of piece.notes) {
        sound.play({ midi: note.midi, at: start + (note.beat * 60) / BPM, seconds: (note.beats * 60) / BPM });
      }
      const label = `${piece.label}, ${NAMES[voice]}`;
      after(start, () => (status = `Playing: ${label}.`));
      start += seconds + GAP;
    }
    sound.voice = voices[0]!;
    after(start - GAP, () => {
      playing = null;
      status = 'Finished.';
    });
    details = sound.describe();
    timers.push(
      setTimeout(() => {
        if (!sound.running) {
          error =
            "Your browser hasn't started sound. Check that a speaker or headphones are connected, then try again.";
        }
      }, START_MS),
    );
  }

  // Kept up to date while open: browsers can take a moment to start sound, or pause it later.
  let detailsOpen = $state(false);
  $effect(() => {
    if (!detailsOpen) return;
    details = sound.describe();
    const timer = setInterval(() => (details = sound.describe()), 250);
    return () => clearInterval(timer);
  });

  /** Runs `then` when the audio clock reaches `at`. */
  function after(at: number, then: () => void) {
    timers.push(setTimeout(then, Math.max(0, (at - sound.now()) * 1000)));
  }

  function chooseAmp(value: Amp) {
    amp = value;
    sound.setAmp(value);
  }
</script>

<main>
  <h1>Which guitar sound?</h1>
  <p>
    Guitar Smash is getting sound. There are two ways to make it. Listen to both, on your computer and
    on your iPhone, then say which you prefer.
  </p>
  <ul>
    <li><strong>Recorded:</strong> notes recorded from a real electric guitar. Downloads 0.7 MB, once.</li>
    <li><strong>Generated:</strong> a model of a plucked string, made as it plays. Nothing to download.</li>
  </ul>

  <Choice
    legend="Guitar"
    options={[
      { value: 'recorded', label: 'Recorded' },
      { value: 'generated', label: 'Generated' },
      { value: 'both', label: 'Both in turn' },
    ]}
    value={guitar}
    onchoose={(value) => (guitar = value)}
  />
  <Choice
    legend="Amp"
    options={[
      { value: 'clean', label: 'Clean' },
      { value: 'crunch', label: 'Crunch' },
      { value: 'drive', label: 'Drive' },
    ]}
    value={amp}
    onchoose={chooseAmp}
  />
  <label class="volume">
    Volume
    <input
      type="range"
      min="0"
      max="100"
      bind:value={volume}
      oninput={() => sound.setVolume(volume / 100)}
    />
  </label>

  <fieldset>
    <legend>Listen</legend>
    <div class="pieces">
      {#each PIECES as piece (piece.id)}
        <button type="button" aria-pressed={playing === piece.id} onclick={() => play(piece)}>
          {piece.label}
        </button>
      {/each}
      <button type="button" class="stop" onclick={stop}>Stop</button>
    </div>
  </fieldset>

  <p class="status" role="status">{status}</p>
  {#if error}<p role="alert">{error}</p>{/if}

  <h2>What to listen for</h2>
  <ul>
    <li>Does it sound like an electric guitar through an amp?</li>
    <li>Are low and high notes equally pleasant? Try <em>Every note on the neck</em>.</li>
    <li>Does it play straight away when you tap, with no delay?</li>
    <li>On iPhone: does it play with the silent switch on, and through headphones?</li>
  </ul>

  <details bind:open={detailsOpen}>
    <summary>Technical details</summary>
    <pre>{details || 'Play something first.'}</pre>
  </details>

  <p class="credit">
    Recorded notes from the FluidR3 GM sound library by Frank Wen, under the
    <a href="./sounds/LICENSE-FluidR3.txt">MIT licence</a>.
  </p>
</main>

<style>
  main {
    max-width: 760px;
    padding-block: 20px;
  }
  h2 {
    margin: 24px 0 0;
  }
  .volume {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-block: 12px;
    font-weight: 600;
  }
  .volume input {
    flex: 1;
    max-width: 320px;
  }
  .pieces {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 8px;
  }
  .stop {
    font-weight: 800;
  }
  .status {
    min-height: 1.5em;
    font-weight: 600;
  }
  pre {
    padding: 14px;
    border-radius: 10px;
    background: var(--panel);
    font-size: 13px;
    white-space: pre-wrap;
  }
  .credit {
    margin-top: 32px;
    font-size: 14px;
  }
</style>
