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
    otherScale,
    pretty,
    type Key,
    type Mode,
    type OtherScale,
    type Role,
  } from './lib/music/theory';

  const ROLES: { role: Role; label: string }[] = [
    { role: 'root', label: 'Root' },
    { role: 'third', label: '3rd' },
    { role: 'fifth', label: '5th' },
  ];

  let key = $state<Key>('G');
  let mode = $state<Mode>('Aeolian');
  let scaleType = $state<'modes' | OtherScale>('modes');
  let keep = $state<'key' | 'root'>('key');
  let chosenStart = $state<number | null>(null);
  let show = $state<'faded' | 'only' | 'whole'>('faded');
  let labels = $state<'names' | 'intervals' | 'none'>('names');
  let highlights = $state<Record<Role, boolean>>({ root: true, third: true, fifth: true });
  let comparison = $state<{ text: string; changed: number[] } | null>(null);

  let innerWidth = $state(0);
  let innerHeight = $state(0);
  let headerHeight = $state(0);
  let modeStrip = $state<HTMLElement>();

  const modal = $derived(scaleType === 'modes');
  const scale = $derived(scaleType === 'modes' ? modeOfKey(key, mode) : otherScale(key, scaleType));
  const start = $derived(chosenStart ?? defaultStartFret(scale));
  const usesPosition = $derived(modal && show !== 'whole');
  const notes = $derived.by(() => {
    const all = boardNotes(scale, usesPosition ? positionFrom(scale, start) : null);
    return show === 'only' ? all.filter((n) => n.inPosition) : all;
  });
  // A phone on its side. Keep in step with the last media query in app.css.
  const landscape = $derived(innerHeight <= 500 && innerWidth >= 500);
  const compact = $derived(innerWidth < 600 || landscape);
  const title = $derived(pretty(scale.root.name) + scale.name.slice(scale.root.name.length));

  const fretName = (fret: number) => (fret ? `Fret ${fret}` : 'Open');

  function chooseMode(next: Mode) {
    if (next === mode) return;
    const before = scale;
    const nextKey = keep === 'root' ? keyForRoot(scale.root.chroma, next) : key;
    const after = modeOfKey(nextKey, next);
    comparison = null;
    if (keep === 'root') {
      const moved = after.notes
        .map((note, i) => ({ note, old: before.notes[i]! }))
        .filter(({ note, old }) => note.chroma !== old.chroma);
      const list = moved.map(({ note, old }) => `${pretty(old.name)} became ${pretty(note.name)}`);
      comparison = {
        text: `Compared with ${title}: ${list.join(', ')}.`,
        changed: moved.map(({ note }) => note.chroma),
      };
    }
    key = nextKey;
    mode = next;
    chosenStart = null;
  }

  function reset() {
    comparison = null;
    chosenStart = null;
  }

  // Keep the chosen mode in sight on small screens, including after the header changes height.
  $effect(() => {
    const button = modeStrip?.children[MODES.indexOf(mode)] as HTMLElement | undefined;
    if (!modeStrip || !button || !innerWidth || !headerHeight) return;
    const strip = modeStrip.getBoundingClientRect();
    const chosen = button.getBoundingClientRect();
    modeStrip.scrollBy(
      chosen.left - strip.left - (strip.width - chosen.width) / 2,
      chosen.top - strip.top - (strip.height - chosen.height) / 2,
    );
  });
</script>

<svelte:window bind:innerWidth bind:innerHeight />

<header bind:offsetHeight={headerHeight}>
  <div class="logo">Guitar Smash</div>
  <div class="title">
    <h1>{title}</h1>
    <p aria-live="polite">
      <span class="context">
        {keyLabel(key)}.
        {#if usesPosition}Starts on the low E string, {start ? `fret ${start}` : 'open'}.{/if}
      </span>
      {#if comparison}<span class="comparison">{comparison.text}</span>{/if}
    </p>
  </div>
  <div class="pickers">
    <label>
      Key
      <select bind:value={key} onchange={reset}>
        {#each KEYS as k (k)}<option value={k}>{keyLabel(k)}</option>{/each}
      </select>
    </label>
    <label>
      Scale
      <select bind:value={scaleType} onchange={reset}>
        <option value="modes">Full scale (modes)</option>
        {#each OTHER_SCALES as type (type)}
          <option value={type}>{type[0]!.toUpperCase() + type.slice(1)}</option>
        {/each}
      </select>
    </label>
  </div>
</header>

<main>
  <div class="stage" class:modal>
  {#if modal}
    <div class="modes" role="group" aria-label="Mode" bind:this={modeStrip}>
      {#each MODES as m (m)}
        {@const parent = keep === 'root' ? keyForRoot(scale.root.chroma, m) : key}
        {@const option = modeOfKey(parent, m)}
        <button type="button" aria-pressed={m === mode} onclick={() => chooseMode(m)}>
          {m}
          <span>
            {keep === 'root'
              ? `${pretty(parent)} major`
              : `${pretty(option.root.name)}, fret ${defaultStartFret(option)}`}
          </span>
        </button>
      {/each}
    </div>
  {/if}

  <Fretboard
    {notes}
    {title}
    {labels}
    {highlights}
    {compact}
    changed={comparison?.changed ?? []}
    zoom={compact && usesPosition}
    maxHeight={landscape ? innerHeight - headerHeight - 8 : null}
  />
  </div>

  <div class="controls">
    <fieldset>
      <legend>Highlight</legend>
      <div class="row">
        {#each ROLES as { role, label } (role)}
          <button
            type="button"
            aria-pressed={highlights[role]}
            onclick={() => (highlights[role] = !highlights[role])}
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
      value={labels}
      onchoose={(v) => (labels = v)}
    />
    {#if modal}
      <Choice
        legend="Show"
        options={[
          { value: 'faded', label: 'Position in key' },
          { value: 'only', label: 'Position only' },
          { value: 'whole', label: 'Whole neck' },
        ]}
        value={show}
        onchoose={(v) => (show = v)}
      />
      {#if usesPosition}
        <Choice
          legend="Place on neck"
          options={startFrets(scale).map((value) => ({ value, label: fretName(value) }))}
          value={start}
          onchoose={(v) => (chosenStart = v)}
        />
      {/if}
      <Choice
        legend="When changing mode"
        options={[
          { value: 'key', label: 'Keep the key' },
          { value: 'root', label: `Keep ${pretty(scale.root.name)} as root` },
        ]}
        value={keep}
        onchoose={(v) => {
          keep = v;
          comparison = null;
        }}
      />
    {/if}
  </div>
</main>
