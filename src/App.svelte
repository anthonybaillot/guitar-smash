<script lang="ts">
  import Choice from './lib/components/Choice.svelte';
  import Fretboard from './lib/components/Fretboard.svelte';
  import NoteShape from './lib/components/NoteShape.svelte';
  import { boardNotes } from './lib/music/guitar';
  import { defaultStartFret, positionFrom, startFrets } from './lib/music/positions';
  import {
    KEYS,
    keyForRoot,
    keyLabel,
    MODES,
    modeOfKey,
    OTHER_SCALES,
    pretty,
    type Mode,
    type Role,
  } from './lib/music/theory';
  import {
    chooseView,
    readLeftHanded,
    readSaved,
    save,
    saveLeftHanded,
    scaleOf,
    toQuery,
  } from './lib/view';

  const ROLES: { role: Role; label: string }[] = [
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

  const modal = $derived(view.scale === 'modes');
  const scale = $derived(scaleOf(view));
  const start = $derived(view.start ?? defaultStartFret(scale));
  const usesPosition = $derived(modal && view.show !== 'whole');
  const notes = $derived.by(() => {
    const all = boardNotes(scale, usesPosition ? positionFrom(scale, start) : null);
    return view.show === 'only' ? all.filter((n) => n.inPosition) : all;
  });
  // Phones, either way up. Keep in step with the media queries in app.css.
  const compact = $derived(innerWidth < 600 || innerHeight <= 500);
  const title = $derived(pretty(scale.root.name) + scale.name.slice(scale.root.name.length));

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
    view.key = nextKey;
    view.mode = next;
    view.start = null;
  }

  function stepMode(by: 1 | -1) {
    chooseMode(MODES[(MODES.indexOf(view.mode) + by + MODES.length) % MODES.length]!);
  }

  type Panel = 'scale' | 'view';
  let panel = $state<Panel | null>(null);
  const toggles = $state<Partial<Record<Panel, HTMLElement>>>({});
  const toggle = (name: Panel) => (panel = panel === name ? null : name);
  function closePanel() {
    if (panel) toggles[panel]?.focus();
    panel = null;
  }

  function reset() {
    comparison = null;
    view.start = null;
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

<div class="app" class:open={panel}>
  <header><div class="logo">Guitar Smash</div></header>

  <main>
    <p class="message" aria-live="polite">{comparison?.text ?? ''}</p>
    <div class="slot" bind:clientHeight={boardSpace}>
      <Fretboard
        {notes}
        {title}
        labels={view.labels}
        highlights={view.highlights}
        {compact}
        {leftHanded}
        changed={comparison?.changed ?? []}
        zoom={compact && usesPosition}
        maxHeight={boardSpace}
      />
    </div>
  </main>

  <nav class="bar" aria-label="Controls">
    {#if modal}
      <button type="button" class="step" aria-label="Previous mode" onclick={() => stepMode(-1)}>
        {@render chevron('left')}
      </button>
    {/if}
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
            Key of {pretty(view.key)}{usesPosition ? ` · ${start ? `fret ${start}` : 'open'}` : ''}
          </span>
        </span>
        {@render chevron(panel === 'scale' ? 'down' : 'up')}
      </button>
    </h1>
    {#if modal}
      <button type="button" class="step" aria-label="Next mode" onclick={() => stepMode(1)}>
        {@render chevron('right')}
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
  </nav>

  <section id="panel" class="panel" aria-label={panel === 'view' ? 'View options' : 'Key and mode'} hidden={!panel}>
    {#if panel === 'scale'}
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
      {#if modal}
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
        <Choice
          legend="When changing mode"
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
        {#if usesPosition}
          <Choice
            legend="Place on neck"
            options={startFrets(scale).map((value) => ({ value, label: fretName(value) }))}
            value={start}
            onchoose={(v) => (view.start = v)}
          />
        {/if}
      {/if}
    {:else if panel === 'view'}
      <fieldset>
        <legend>Highlight</legend>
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
        options={[
          { value: 'names', label: 'Notes' },
          { value: 'intervals', label: 'Intervals' },
          { value: 'none', label: 'None' },
        ]}
        value={view.labels}
        onchoose={(v) => (view.labels = v)}
      />
      {#if modal}
        <Choice
          legend="Show"
          options={[
            { value: 'faded', label: 'Position in key' },
            { value: 'only', label: 'Position only' },
            { value: 'whole', label: 'Whole neck' },
          ]}
          value={view.show}
          onchoose={(v) => (view.show = v)}
        />
      {/if}
      <Choice
        legend="Guitar"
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
    {/if}
  </section>
</div>
