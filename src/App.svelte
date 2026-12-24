<script lang="ts">
  import Choice from './lib/components/Choice.svelte';
  import Fretboard from './lib/components/Fretboard.svelte';
  import HelpSheet from './lib/components/HelpSheet.svelte';
  import Tour from './lib/components/Tour.svelte';
  import { HELP_IN_VIEW, NOTES, readSeen, saveSeen, TIPS, TOUR, type Tip } from './lib/help';
  import { Listener, TROUBLE } from './lib/listen.svelte';
  import NoteShape from './lib/components/NoteShape.svelte';
  import {
    chordOf,
    compactOf,
    heardSpots,
    nameSpot,
    neighbourOf,
    notesToDraw,
    shapeOf,
    startOf,
    startsFor,
    stepSpot,
    usualStart,
  } from './lib/board';
  import { chordsInKey, shapesFor } from './lib/music/chords';
  import { STANDARD_TUNING, STRING_NAMES } from './lib/music/guitar';
  import { defaultStartFret, mainNotes } from './lib/music/positions';
  import {
    KEYS,
    keyForRoot,
    keyLabel,
    MODES,
    modeOfKey,
    noteName,
    octaveOf,
    OTHER_SCALES,
    pretty,
    type Mode,
  } from './lib/music/theory';
  import {
    chooseView,
    readLeftHanded,
    readSaved,
    save,
    saveLeftHanded,
    scaleOf,
    toQuery,
    type ScaleRole,
  } from './lib/view';

  const ROLES: { role: ScaleRole; label: string }[] = [
    { role: 'root', label: 'Root' },
    { role: 'third', label: '3rd' },
    { role: 'fifth', label: '5th' },
  ];

  const view = $state(chooseView(location.search, readSaved()));
  let comparison = $state<{ text: string; changed: number[] } | null>(null);

  let leftHanded = $state(readLeftHanded());
  let innerWidth = $state(0);
  let innerHeight = $state(0);
  let boardSpace = $state(0);

  // Help (ADR-0013). The header is hidden on a phone held sideways: keep in step with app.css.
  const seen = $state(readSeen());
  let helpOpen = $state(false);
  let touring = $state(false);
  let notesOn = $state(false);
  let helpButton = $state<HTMLElement>();
  const headerHidden = $derived(innerHeight <= 500 && innerWidth >= 500);
  const notesText = $derived(notesOn ? NOTES : null);
  function remember(change: () => void) {
    change();
    saveSeen($state.snapshot(seen));
  }
  function startTour() {
    panel = null;
    helpOpen = false;
    touring = true;
  }
  const tourSteps = $derived(
    TOUR.filter((s) => s.target !== 'chords' || modal).map((s) => {
      const step = s.target === 'help' && headerHidden ? HELP_IN_VIEW : s;
      const find = (): Element[] => {
        if (step.target === 'board') return [...document.querySelectorAll('.slot svg')].slice(0, 1);
        if (step.target === 'arrows') return [...document.querySelectorAll('.bar .step')];
        const el = { name: toggles.scale, chords: toggles.chords, view: toggles.view, help: helpButton }[step.target];
        return el ? [el] : [];
      };
      return { step, find };
    }),
  );

  const modal = $derived(view.scale === 'modes');
  const scale = $derived(scaleOf(view));
  const start = $derived(startOf(view));
  const usesPosition = $derived(view.show !== 'whole');
  const notes = $derived(notesToDraw(view));
  const chords = $derived(chordsInKey(view.key, view.sevenths));
  const chord = $derived(chordOf(view));
  const shape = $derived(shapeOf(view));
  const compactShape = $derived(compactOf(view));
  const boxNotes = $derived(mainNotes(scale));
  // Phones, either way up. Keep in step with the media queries in app.css.
  const compact = $derived(innerWidth < 600 || innerHeight <= 500);
  const title = $derived(pretty(scale.root.name) + scale.name.slice(scale.root.name.length));

  const chordName = $derived(chord && pretty(chord.name));

  // Listening (US-15, US-16). The microphone only starts when asked.
  const listener = new Listener();
  const listening = $derived(listener.state === 'on');
  const heard = $derived(listener.midi === null ? [] : heardSpots(view, notes, listener.midi));
  const heardName = $derived(listener.midi === null ? '' : noteName(listener.midi, scale));
  const heardOutside = $derived(heard.length > 0 && !heard[0]!.inScale);
  const openString = $derived(listener.midi === null ? -1 : STANDARD_TUNING.indexOf(listener.midi));
  const centsShown = $derived(Math.round(listener.cents));
  const inTune = $derived(Math.abs(listener.cents) < 5);
  const tunerText = $derived.by(() => {
    if (listener.midi === null) return 'Play one string at a time.';
    if (inTune) return 'In tune';
    return centsShown < 0
      ? `${-centsShown} cents flat: tighten the string`
      : `${centsShown} cents sharp: loosen the string`;
  });

  // A tip shows until it is dismissed or what it is about goes away, then never again.
  const tip = $derived.by((): { id: Tip; text: string } | null => {
    if (listening && !seen.tips.includes('listen')) return { id: 'listen', text: TIPS.listen() };
    if (shape && !seen.tips.includes('shape')) return { id: 'shape', text: TIPS.shape() };
    if (chord && !shape && chordName && !seen.tips.includes('chord'))
      return { id: 'chord', text: TIPS.chord(chordName) };
    return null;
  });
  let lastTip: Tip | null = null;
  $effect(() => {
    const id = tip?.id ?? null;
    if (lastTip && lastTip !== id && !seen.tips.includes(lastTip)) {
      const done = lastTip;
      remember(() => seen.tips.push(done));
    }
    lastTip = id;
  });
  const messages = $derived.by(() => {
    const all: string[] = [];
    if (chord && shape) all.push(`${chordName} chord: play the notes together.`);
    else if (chord) {
      const elsewhere = compactShape && compactShape.start !== start;
      const name = elsewhere
        ? `Nearest ${chordName} arpeggio, ${fretName(compactShape.start).toLowerCase()}`
        : `${chordName} arpeggio`;
      all.push(`${name}: ${chord.notes.map((n) => pretty(n.name)).join(', ')}.`);
    }
    if (view.show === 'both' && !shape) {
      const next = neighbourOf(view);
      all.push(`Outlined: ${nameSpot(view, next)}, ${fretName(next.start).toLowerCase()}. Ringed: in both.`);
    }
    return all.join(' ');
  });

  const fretName = (fret: number) => (fret ? `Fret ${fret}` : 'Open');

  function chooseMode(next: Mode) {
    if (next === view.mode) return;
    const before = scale;
    const nextKey = view.keep === 'root' ? keyForRoot(scale.root.chroma, next) : view.key;
    const after = modeOfKey(nextKey, next);
    comparison = null;
    if (view.keep === 'root') {
      const moved = after.notes
        .map((note, i) => ({ note, old: before.notes[i]! }))
        .filter(({ note, old }) => note.chroma !== old.chroma);
      const list = moved.map(({ note, old }) => `${pretty(old.name)} became ${pretty(note.name)}`);
      comparison = {
        text: `Compared with ${title}: ${list.join(', ')}.`,
        changed: moved.map(({ note }) => note.chroma),
      };
    }
    if (chord && nextKey !== view.key) {
      // Keep a chord on the same root if the new key has one, such as Em becoming E.
      const root = chord.notes[0]!.chroma;
      const same = chordsInKey(nextKey, false).findIndex((c) => c.notes[0]!.chroma === root);
      view.chord = same < 0 ? null : same;
    }
    view.key = nextKey;
    view.mode = next;
    view.start = null;
    view.shape = null;
  }

  // Keeping the root means comparing modes in one place. Otherwise, move along the neck.
  const comparing = $derived(modal && view.keep === 'root');
  function step(by: 1 | -1) {
    if (comparing) {
      chooseMode(MODES[(MODES.indexOf(view.mode) + by + MODES.length) % MODES.length]!);
      return;
    }
    const spot = stepSpot(view, by);
    comparison = null;
    view.mode = spot.mode;
    view.box = spot.box;
    view.start = null;
    view.shape = null;
    if (usualStart(view) !== spot.start) view.start = spot.start;
  }
  /** The arrow points the way the position moves, so the two swap on a left-handed neck. */
  const arrows = $derived(
    (['left', 'right'] as const).map((side) => {
      const up = (side === 'right') !== (leftHanded && !comparing);
      const by: 1 | -1 = up ? 1 : -1;
      return { side, by, label: `${up ? 'Next' : 'Previous'} ${comparing ? 'mode' : 'position'}` };
    }),
  );

  function chooseChord(degree: number) {
    view.chord = view.chord === degree ? null : degree;
    view.shape = null;
  }

  type Panel = 'scale' | 'chords' | 'view' | 'listen';
  const PANEL_NAMES: Record<Panel, string> = {
    scale: 'Key and position',
    chords: 'Chords and arpeggios',
    view: 'View options',
    listen: 'Listen',
  };
  let panel = $state<Panel | null>(null);
  const toggles = $state<Partial<Record<Panel, HTMLElement>>>({});
  function toggle(name: Panel) {
    panel = panel === name ? null : name;
    notesOn = false;
  }
  // The tuner measures more precisely, which takes more work, only while it can be seen.
  $effect(() => {
    listener.tuning = panel === 'listen';
  });

  function closePanel() {
    if (panel) toggles[panel]?.focus();
    panel = null;
  }

  function reset() {
    comparison = null;
    view.start = null;
    view.shape = null;
    view.box = 1;
  }

  // Opening someone's link must not replace the saved view until something is changed.
  const opened = toQuery(view);
  let touched = false;
  $effect(() => {
    const query = toQuery(view);
    try {
      history.replaceState(null, '', `?${query}`);
    } catch {
      // Safari refuses after too many quick changes. Copy link still works.
    }
    touched ||= query !== opened;
    if (touched) save(query);
  });

  let shared = $state<'copied' | 'manual' | null>(null);
  const link = $derived(`${location.origin}${location.pathname}?${toQuery(view)}`);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      shared = 'copied';
    } catch {
      shared = 'manual';
    }
  }
  $effect(() => {
    void link; // a message about an older view would be misleading
    shared = null;
  });
</script>

<svelte:window
  bind:innerWidth
  bind:innerHeight
  onkeydown={(e) => {
    if (e.key === 'Escape' && panel) closePanel();
  }}
/>

{#snippet chevron(direction: 'left' | 'right' | 'up' | 'down')}
  <svg class="chevron {direction}" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{/snippet}

<!-- In the header, or in the bar on a phone held sideways, where the header is hidden. -->
{#snippet listenToggle()}
  <button
    type="button"
    class="listen"
    class:on={listening}
    bind:this={toggles.listen}
    aria-label={listening ? 'Listen: microphone on' : 'Listen'}
    aria-expanded={panel === 'listen'}
    aria-controls="panel"
    onclick={() => toggle('listen')}
  >
    <svg class="mic" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    </svg>
    <span class="label">Listen</span>
  </button>
{/snippet}

{#snippet arrow(index: 0 | 1)}
  {@const { side, by, label } = arrows[index]!}
  <button type="button" class="step" aria-label={label} onclick={() => step(by)}>
    {@render chevron(side)}
  </button>
{/snippet}

<div class="app" class:open={panel}>
  <header>
    <div class="logo">Guitar Smash</div>
    {#if !headerHidden}
      <div class="tools">
        {@render listenToggle()}
        <button type="button" class="round" aria-label="Help" bind:this={helpButton} onclick={() => (helpOpen = true)}>?</button>
      </div>
    {/if}
  </header>

  <main>
    {#if listening}
      <div class="listening">
        <span class="dot" aria-hidden="true"></span>
        <p>
          Listening{#if heardName}: <b>{pretty(heardName)}</b>{heardOutside ? ', not in the scale' : ''}{/if}
        </p>
        <button type="button" aria-label="Stop listening" onclick={() => listener.stop()}>Stop</button>
      </div>
    {/if}
    <p class="message" aria-live="polite">
      {#if comparison}{comparison.text}{/if}
      {#if messages}<span class="extra">{messages}</span>{/if}
    </p>
    {#if tip}
      <div class="tip">
        <p><b>Tip:</b> {tip.text}</p>
        <button type="button" onclick={() => remember(() => seen.tips.push(tip.id))}>Got it</button>
      </div>
    {/if}
    <div class="slot" bind:clientHeight={boardSpace}>
      <Fretboard
        {notes}
        {title}
        labels={view.labels}
        highlights={view.highlights}
        chord={chord !== null}
        muted={shape && shape.muted}
        {compact}
        {leftHanded}
        changed={comparison?.changed ?? []}
        zoom={compact && (usesPosition || shape !== null)}
        maxHeight={boardSpace}
        {heard}
        {heardName}
      />
    </div>
  </main>

  <nav class="bar" aria-label="Controls">
    {@render arrow(0)}
    <h1>
      <button
        type="button"
        bind:this={toggles.scale}
        aria-expanded={panel === 'scale'}
        aria-controls="panel"
        onclick={() => toggle('scale')}
      >
        <span class="current">
          <span class="name">{title}</span>
          <span class="detail">
            {modal ? `Key of ${pretty(view.key)}` : `Position ${view.box}`}{usesPosition
              ? ` · ${start ? `fret ${start}` : 'open'}`
              : ''}
          </span>
        </span>
        {@render chevron(panel === 'scale' ? 'down' : 'up')}
      </button>
    </h1>
    {@render arrow(1)}
    {#if modal}
      <button
        type="button"
        class:active={chord}
        bind:this={toggles.chords}
        aria-label={chord ? `Chords: ${chordName} shown` : 'Chords'}
        aria-expanded={panel === 'chords'}
        aria-controls="panel"
        onclick={() => toggle('chords')}
      >
        {chordName ?? 'Chords'} {@render chevron(panel === 'chords' ? 'down' : 'up')}
      </button>
    {/if}
    <button
      type="button"
      bind:this={toggles.view}
      aria-expanded={panel === 'view'}
      aria-controls="panel"
      onclick={() => toggle('view')}
    >
      View {@render chevron(panel === 'view' ? 'down' : 'up')}
    </button>
    {#if headerHidden}{@render listenToggle()}{/if}
  </nav>

  <section id="panel" class="panel" aria-label={panel && PANEL_NAMES[panel]} hidden={!panel}>
    {#if panel}
      <div class="panel-head">
        <h2>{PANEL_NAMES[panel]}</h2>
        <button type="button" class="about" aria-pressed={notesOn} onclick={() => (notesOn = !notesOn)}>
          <span class="i" aria-hidden="true">i</span> About these
        </button>
      </div>
    {/if}
    {#if panel === 'scale'}
      <div class="group">
        {#if notesText}<p class="note">{notesText.scale.pickers}</p>{/if}
        <div class="pickers">
          <label>
            Key
            <select bind:value={view.key} onchange={reset}>
              {#each KEYS as k (k)}<option value={k}>{keyLabel(k)}</option>{/each}
            </select>
          </label>
          <label>
            Scale
            <select bind:value={view.scale} onchange={reset}>
              <option value="modes">Full scale (modes)</option>
              {#each OTHER_SCALES as type (type)}
                <option value={type}>{type[0]!.toUpperCase() + type.slice(1)}</option>
              {/each}
            </select>
          </label>
        </div>
      </div>
      {#if modal}
        <div class="group">
          {#if notesText}<p class="note">{notesText.scale.mode}</p>{/if}
          <div class="modes" role="group" aria-label="Mode">
            {#each MODES as m (m)}
              {@const parent = view.keep === 'root' ? keyForRoot(scale.root.chroma, m) : view.key}
              {@const option = modeOfKey(parent, m)}
              <button type="button" aria-pressed={m === view.mode} onclick={() => chooseMode(m)}>
                {m}
                <span>
                  {view.keep === 'root'
                    ? `Key of ${pretty(parent)}`
                    : `${pretty(option.root.name)}, fret ${defaultStartFret(option)}`}
                </span>
              </button>
            {/each}
          </div>
        </div>
        <Choice
          legend="When changing mode"
          note={notesText?.scale.keep}
          options={[
            { value: 'key', label: 'Keep the key' },
            { value: 'root', label: `Keep ${pretty(scale.root.name)} as root` },
          ]}
          value={view.keep}
          onchoose={(v) => {
            view.keep = v;
            comparison = null;
          }}
        />
      {:else}
        <div class="group">
          {#if notesText}<p class="note">{notesText.scale.position}</p>{/if}
          <div class="modes" role="group" aria-label="Position">
            {#each boxNotes as note, i (note.name)}
              <button
                type="button"
                aria-pressed={view.box === i + 1}
                onclick={() => {
                  view.box = i + 1;
                  view.start = null;
                }}
              >
                Position {i + 1}
                <span>{pretty(note.name)}, fret {defaultStartFret(scale, note)}</span>
              </button>
            {/each}
          </div>
        </div>
      {/if}
      {#if usesPosition}
        <Choice
          legend="Place on neck"
          note={notesText?.scale.place}
          options={startsFor(view).map((value) => ({ value, label: fretName(value) }))}
          value={start}
          onchoose={(v) => {
            view.start = v;
            view.shape = null;
          }}
        />
      {/if}
    {:else if panel === 'chords'}
      <div class="group">
        {#if notesText}<p class="note">{notesText.chords.chord}</p>{/if}
        <div class="modes chords" role="group" aria-label="Chord">
          <button
            type="button"
            aria-pressed={!chord}
            onclick={() => {
              view.chord = null;
              view.shape = null;
            }}
          >
            No chord
          </button>
          {#each chords as c, i (c.name)}
            <button type="button" aria-pressed={view.chord === i} onclick={() => chooseChord(i)}>
              {pretty(c.name)}
            </button>
          {/each}
        </div>
      </div>
      <Choice
        legend="Play as"
        note={notesText?.chords.play}
        options={[
          { value: 'arpeggio', label: 'Arpeggio' },
          { value: 'shape', label: 'Chord shape' },
        ]}
        value={view.play}
        onchoose={(v) => (view.play = v)}
      />
      <Choice
        legend="Notes in each chord"
        note={notesText?.chords.notes}
        options={[
          { value: 'three', label: 'Three' },
          { value: 'four', label: 'Four (7ths)' },
        ]}
        value={view.sevenths ? 'four' : 'three'}
        onchoose={(v) => {
          view.sevenths = v === 'four';
          view.shape = null;
        }}
      />
      {#if chord && shape}
        <Choice
          legend="Shape, by its lowest note"
          note={notesText?.chords.shape}
          options={shapesFor(chord).map((s) => ({
            value: s.id,
            label: `${STRING_NAMES[s.rootString]} ${s.rootFret || 'open'}${s.id.endsWith('o') ? ' (open)' : ''}`,
          }))}
          value={shape.id}
          onchoose={(v) => (view.shape = v)}
        />
      {:else if usesPosition}
        <Choice
          legend="Arpeggio fingering"
          note={notesText?.chords.fingering}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'scale', label: 'Follow the scale' },
          ]}
          value={view.fingering}
          onchoose={(v) => (view.fingering = v)}
        />
        <Choice
          legend="Playing order"
          note={notesText?.chords.order}
          options={[
            { value: 'on', label: 'Numbered' },
            { value: 'off', label: 'Off' },
          ]}
          value={view.order ? 'on' : 'off'}
          onchoose={(v) => (view.order = v === 'on')}
        />
      {/if}
    {:else if panel === 'view'}
      {#if headerHidden}
        <fieldset>
          <legend>Help</legend>
          {#if notesText}<p class="note">{notesText.view.help}</p>{/if}
          <div class="row"><button type="button" onclick={() => (helpOpen = true)}>Tour and help</button></div>
        </fieldset>
      {/if}
      <fieldset>
        <legend>Highlight</legend>
        {#if notesText}<p class="note">{notesText.view.highlight}</p>{/if}
        <div class="row">
          {#each ROLES as { role, label } (role)}
            <button
              type="button"
              aria-pressed={view.highlights[role]}
              onclick={() => (view.highlights[role] = !view.highlights[role])}
            >
              <svg width="22" height="22" aria-hidden="true"><NoteShape {role} x={11} y={11} r={9} /></svg>
              {label}
            </button>
          {/each}
        </div>
      </fieldset>
      <Choice
        legend="Labels"
        note={notesText?.view.labels}
        options={[
          { value: 'names', label: 'Notes' },
          { value: 'intervals', label: 'Intervals' },
          { value: 'none', label: 'None' },
        ]}
        value={view.labels}
        onchoose={(v) => (view.labels = v)}
      />
      <Choice
        legend="Show"
        note={notesText?.view.show}
        options={[
          { value: 'faded', label: 'Position in key' },
          { value: 'only', label: 'Position only' },
          { value: 'both', label: 'Next position too' },
          { value: 'whole', label: 'Whole neck' },
        ]}
        value={view.show}
        onchoose={(v) => (view.show = v)}
      />
      <Choice
        legend="Guitar"
        note={notesText?.view.guitar}
        options={[
          { value: 'right', label: 'Right-handed' },
          { value: 'left', label: 'Left-handed' },
        ]}
        value={leftHanded ? 'left' : 'right'}
        onchoose={(v) => {
          leftHanded = v === 'left';
          saveLeftHanded(leftHanded);
        }}
      />
      <fieldset>
        <legend>Share this view</legend>
        {#if notesText}<p class="note">{notesText.view.share}</p>{/if}
        <div class="row">
          <button type="button" onclick={copyLink}>Copy link</button>
          <span class="shared" role="status">{shared === 'copied' ? 'Link copied' : ''}</span>
          {#if shared === 'manual'}
            <label class="manual">
              Copy this link
              <input type="text" readonly value={link} onfocus={(e) => e.currentTarget.select()} />
            </label>
          {/if}
        </div>
      </fieldset>
    {:else if panel === 'listen'}
      <div class="group">
        {#if notesText}<p class="note">{notesText.listen.microphone}</p>{/if}
        <p class="privacy">Sound is analysed on this device. It is never recorded or sent anywhere.</p>
        <div class="row">
          {#if listener.state === 'off'}
            <button type="button" class="primary" onclick={() => listener.start()}>Start listening</button>
          {:else}
            <button type="button" onclick={() => listener.stop()}>Stop listening</button>
            {#if listening}
              <meter class="level" aria-label="Sound level" min="0" max="1" low="0.25" high="0.95" optimum="0.6" value={listener.level}></meter>
            {:else}
              <span class="waiting">Starting…</span>
            {/if}
          {/if}
        </div>
        {#if listener.trouble}
          <p class="problem" role="alert">{TROUBLE[listener.trouble]}</p>
        {/if}
        {#if listener.silent}
          <div class="problem" role="alert">
            <p>The microphone is on, but no sound is reaching the app.</p>
            <button type="button" onclick={() => listener.resume()}>Start sound</button>
            <p class="small">If that doesn't help, stop listening and start again. Details: {listener.details}</p>
          </div>
        {:else if listener.tooLoud}
          <p class="problem" role="alert">Too loud: turn the amp down a little, or move this device further away.</p>
        {:else if listener.quiet}
          <p class="problem" role="status">
            Nothing heard yet. Play a note, and if nothing lights up, move this device nearer the amp or turn the amp up.
          </p>
        {/if}
      </div>
      {#if listening}
        <div class="group">
          {#if notesText}<p class="note">{notesText.listen.tuner}</p>{/if}
          <h3 class="group-title">Tuner</h3>
          <div class="tuner" class:tuned={listener.midi !== null && inTune}>
            <p class="tuned-note">
              <span class="tuned-name">{#if listener.midi === null}–{:else}{pretty(heardName)}<sub>{octaveOf(listener.midi)}</sub>{/if}</span>
              {#if openString >= 0}<span>{STRING_NAMES[openString]} string</span>{/if}
            </p>
            <svg class="gauge" viewBox="0 0 200 30" aria-hidden="true">
              <rect class="track" x="0" y="8" width="200" height="14" rx="7" />
              <rect class="zone" x="90" y="4" width="20" height="22" rx="4" />
              {#each [-40, -20, 20, 40] as tick (tick)}
                <rect class="tick" x={99.5 + tick * 2} y="11" width="1" height="8" />
              {/each}
              {#if listener.midi !== null}
                <rect class="needle" x={98 + Math.max(-50, Math.min(50, listener.cents)) * 2} y="1" width="4" height="28" rx="2" />
              {/if}
            </svg>
            <p class="tuner-text">{tunerText}</p>
          </div>
        </div>
      {/if}
    {/if}
  </section>
</div>

{#if !seen.welcomed}
  <dialog
    class="welcome"
    aria-labelledby="welcome-title"
    {@attach (d: HTMLDialogElement) => d.showModal()}
    onclose={() => remember(() => (seen.welcomed = true))}
  >
    <h2 id="welcome-title">Welcome to Guitar Smash</h2>
    <p>See scales, modes, chords and arpeggios on the neck of your guitar, in any key.</p>
    <form method="dialog" class="actions">
      <button class="primary" value="tour" onclick={startTour}>Show me around</button>
      <button>Just explore</button>
    </form>
    <p class="small">You can take the tour later from <b>?</b> at the top{headerHidden ? ', or in View' : ''}.</p>
  </dialog>
{/if}
{#if helpOpen}
  <HelpSheet ontour={startTour} onclose={() => (helpOpen = false)} />
{/if}
{#if touring}
  <Tour steps={tourSteps} onclose={() => (touring = false)} />
{/if}
