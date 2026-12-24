<script lang="ts">
  import type { DrawnNote, HeardSpot } from '../board';
  import { LAST_FRET, STRING_NAMES } from '../music/guitar';
  import { pretty, type Role } from '../music/theory';
  import type { ScaleRole } from '../view';
  import NoteShape from './NoteShape.svelte';

  interface Props {
    notes: DrawnNote[];
    title: string;
    labels: 'names' | 'intervals' | 'none';
    highlights: Record<ScaleRole, boolean>;
    /** Chord notes always keep their colours. */
    chord: boolean;
    /** Strings not to play in a chord shape, or null when not showing one. */
    muted: number[] | null;
    /** Pitch classes to ring, after a change of mode. */
    changed: number[];
    /** Show only the frets around the position, for small screens. */
    zoom: boolean;
    compact: boolean;
    /** Mirror the neck, with the nut on the right. */
    leftHanded: boolean;
    /** Shrink the board to fit this height, down to a readable minimum. */
    maxHeight: number;
    /** Where the note being played can be found, while listening. */
    heard?: HeardSpot[];
    /** The name of the note being played, for when it is outside the scale. */
    heardName?: string;
  }
  let {
    notes,
    title,
    labels,
    highlights,
    chord,
    muted,
    changed,
    zoom,
    compact,
    leftHanded,
    maxHeight,
    heard = [],
    heardName = '',
  }: Props = $props();

  const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];
  const TOUCH = 46;

  let width = $state(0);
  let scroller = $state<HTMLElement>();

  // When the whole neck has to scroll, begin at the nut.
  $effect(() => {
    if (scroller && boardWidth > width) scroller.scrollLeft = leftHanded ? boardWidth : 0;
  });

  const pad = $derived(compact ? 8 : 12);

  const view = $derived.by(() => {
    if (!zoom) return { from: 0, count: LAST_FRET + 1 };
    const frets = notes.filter((n) => n.look !== 'faded').map((n) => n.fret);
    const low = Math.min(...frets);
    const span = Math.max(...frets) - low + 1;
    const fits = Math.floor((width - 2 * pad) / TOUCH);
    const count = Math.min(LAST_FRET + 1, Math.max(7, span, fits));
    const centred = low - Math.floor((count - span) / 2);
    return { from: Math.max(0, Math.min(centred, LAST_FRET + 1 - count)), count };
  });

  const column = $derived(Math.max(compact ? (zoom ? 0 : TOUCH) : 24, (width - 2 * pad) / view.count));
  const LABELS = 30;
  const ROWS = 6.24; // six strings plus the margins above and below them
  // Fill the space available, without stretching the neck or squashing the notes.
  const row = $derived.by(() => {
    const widest = Math.min(80, Math.max(44, column * (compact ? 1.15 : 1.05)));
    return Math.max(30, Math.min(widest, (maxHeight - LABELS) / ROWS));
  });
  const radius = $derived(Math.min(column * 0.43, row * 0.43, 30));
  const top = $derived(row * 0.62);
  const bottom = $derived(top + row * 5.5);
  const boardWidth = $derived(column * view.count + 2 * pad);
  const height = $derived(bottom + row * 0.12 + LABELS);
  const frets = $derived(Array.from({ length: view.count }, (_, i) => view.from + i));
  const LAYERS = ['faded', 'next', 'main'];
  const main = $derived(notes.filter((n) => n.look === 'main'));
  const shapeFret = $derived(Math.min(...main.map((n) => n.fret)));
  const line = (points: DrawnNote[]) =>
    points.map((n) => `${x(n.fret)},${y(n.string)}`).join(' ');
  const path = $derived(
    main.filter((n) => n.order !== null).toSorted((a, b) => a.order! - b.order!),
  );
  // Faded notes first, so highlighted ones are drawn on top.
  const visible = $derived(
    notes
      .filter((n) => n.fret >= view.from && n.fret < view.from + view.count)
      .filter((n) => !(muted?.includes(n.string) && n.fret === shapeFret))
      .toSorted((a, b) => LAYERS.indexOf(a.look) - LAYERS.indexOf(b.look)),
  );

  const inView = (fret: number) => fret >= view.from && fret < view.from + view.count;
  // The place in this position last, so it is drawn on top.
  const heardInView = $derived(
    heard.filter((h) => inView(h.fret)).toSorted((a, b) => (a.look === 'here' ? 1 : 0) - (b.look === 'here' ? 1 : 0)),
  );

  const x = (fret: number) => {
    const place = fret - view.from + 0.5;
    return pad + (leftHanded ? view.count - place : place) * column;
  };
  /** The fret wire is on the side nearest the bridge. */
  const wire = (fret: number) => x(fret) + (leftHanded ? -column : column) / 2;
  const y = (string: number) => top + (5 - string) * row;
  const text = (n: DrawnNote) =>
    labels === 'none' ? '' : pretty(labels === 'names' ? n.note.name : n.note.interval);
  const ROLE_NAMES: Record<Role, string> = { root: 'root', third: '3rd', fifth: '5th', seventh: '7th' };
  const describe = (n: DrawnNote) =>
    `${n.fret ? `fret ${n.fret}` : 'open'} ${pretty(n.note.name)}` +
    (n.note.role ? ` (${ROLE_NAMES[n.note.role]})` : '');
  const roleOf = ({ note: { role } }: DrawnNote) =>
    role && (chord || role === 'seventh' || highlights[role]) ? role : null;
  const COLOURS: Record<Role, string> = {
    root: 'var(--root-light)',
    third: 'var(--third)',
    fifth: 'var(--fifth)',
    seventh: 'var(--seventh)',
  };
</script>

<div class="board" bind:clientWidth={width}>
  <!-- Keyboard users need focus here to scroll the whole neck on a phone. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroller" bind:this={scroller} role="region" aria-label="Fretboard" tabindex="0">
    {#if width}
      <svg width={boardWidth} {height} viewBox="0 0 {boardWidth} {height}" aria-hidden="true">
        {#each frets as fret (fret)}
          {#if INLAYS.includes(fret)}
            <circle class="inlay" cx={x(fret)} cy={y(2.5)} r={row * 0.15} />
          {:else if fret === 12}
            <circle class="inlay" cx={x(fret)} cy={y(1.5)} r={row * 0.15} />
            <circle class="inlay" cx={x(fret)} cy={y(3.5)} r={row * 0.15} />
          {/if}
          <rect
            class={fret === 0 ? 'nut' : 'fret'}
            x={wire(fret) - (fret === 0 ? 3 : 1)}
            y={top - row / 2}
            width={fret === 0 ? 6 : 2}
            height={bottom - top + row / 2}
          />
          <text
            class="number"
            class:marked={fret === 0 || fret === 12 || INLAYS.includes(fret)}
            x={x(fret)}
            y={height - 17}>{fret || 'Open'}</text
          >
        {/each}
        {#each STRING_NAMES as name, s (name)}
          <rect class="string" x="0" y={y(s) - (6 - s) * 0.3} width={boardWidth} height={(6 - s) * 0.6} />
        {/each}
        {#if muted}
          <polyline class="grip" points={line(main)} stroke-width={radius * 1.1} />
          {#each muted as s (s)}
            <text class="muted" x={x(shapeFret)} y={y(s)} font-size={Math.max(18, radius * 1.3)}>×</text>
          {/each}
        {:else if path.length}
          <polyline class="path" points={line(path)} />
        {/if}
        {#each visible as n (`${n.string}-${n.fret}`)}
          {@const cx = x(n.fret)}
          {@const cy = y(n.string)}
          {#if n.look === 'main'}
            {@const role = roleOf(n)}
            <g data-note={n.note.name} data-role={role} data-string={n.string} data-fret={n.fret}>
              <NoteShape {role} x={cx} y={cy} r={radius} />
              {#if n.shared}
                <circle class="in-both" {cx} {cy} r={radius * 1.18} />
              {/if}
              {#if changed.includes(n.note.chroma)}
                <circle class="changed" {cx} {cy} r={radius * 1.12} />
              {/if}
              <text
                x={cx}
                y={cy + 0.5}
                font-size={Math.max(13, radius * 0.95)}
                fill={role === 'root' ? '#fff' : 'var(--dark)'}>{text(n)}</text
              >
              {#if n.order !== null}
                <circle class="order" cx={cx + radius * 0.85} cy={cy - radius * 0.8} r={Math.max(8, radius * 0.45)} />
                <text
                  class="order-text"
                  x={cx + radius * 0.85}
                  y={cy - radius * 0.8 + 0.5}
                  font-size={Math.max(11, radius * 0.55)}>{n.order}</text
                >
              {/if}
            </g>
          {:else if n.look === 'next'}
            {@const role = roleOf(n)}
            {@const colour = role ? COLOURS[role] : 'var(--note)'}
            <g data-next={n.note.name} data-string={n.string} data-fret={n.fret}>
              <circle class="next" {cx} {cy} r={radius * 0.82} stroke={colour} />
              <text x={cx} y={cy + 0.5} font-size={Math.max(12, radius * 0.8)} fill={colour}>{text(n)}</text>
            </g>
          {:else}
            <circle class="faded" {cx} {cy} r={radius * 0.68} />
            <text class="faded-text" x={cx} y={cy} font-size={Math.max(11, radius * 0.68)}>{text(n)}</text>
          {/if}
        {/each}
        {#each heardInView as h (`${h.string}-${h.fret}`)}
          {@const cx = x(h.fret)}
          {@const cy = y(h.string)}
          <g class="heard {h.look}" data-heard={h.look} data-outside={h.inScale ? undefined : ''} data-string={h.string} data-fret={h.fret}>
            {#if !h.inScale}
              <circle class="outside" {cx} {cy} r={radius * 0.82} />
              <text x={cx} y={cy + 0.5} font-size={Math.max(12, radius * 0.8)} fill="var(--dark)"
                >{labels === 'none' ? '' : pretty(heardName)}</text
              >
            {/if}
            {#if h.look === 'here'}
              <circle class="glow" {cx} {cy} r={radius * 1.3} />
            {/if}
            <circle class="ring" {cx} {cy} r={radius * (h.look === 'here' ? 1.3 : 1.2)} />
          </g>
        {/each}
      </svg>
    {/if}
    <div class="sr-only">
      <p>{title}, from the lowest string:</p>
      <ul>
        {#each STRING_NAMES as name, s (name)}
          <li>
            {name} string: {main
              .filter((n) => n.string === s)
              .map(describe)
              .join(', ') || 'not played'}
          </li>
        {/each}
      </ul>
    </div>
  </div>
</div>

<style>
  .board {
    width: 100%;
  }
  .scroller {
    position: relative;
    background: var(--wood);
    border-radius: 12px;
    overflow-x: auto;
  }
  svg {
    display: block;
  }
  text {
    font-weight: 800;
    text-anchor: middle;
    dominant-baseline: central;
  }
  .inlay {
    fill: #d9cdbd;
    opacity: 0.55;
  }
  .nut {
    fill: var(--note);
  }
  .fret {
    fill: #b9aca3;
    opacity: 0.75;
  }
  .string {
    fill: #e6ddd2;
    opacity: 0.8;
  }
  .number {
    font-size: 14px;
    fill: #c4b3aa;
  }
  .marked {
    fill: var(--note);
  }
  .faded {
    fill: #5b403a;
    stroke: #8d746b;
  }
  .faded-text {
    fill: #e3d5cb;
  }
  .next {
    fill: var(--wood);
    stroke-width: 2.5;
  }
  .in-both {
    fill: none;
    stroke: var(--note);
    stroke-width: 2.5;
    stroke-dasharray: 5 4;
  }
  .path {
    fill: none;
    stroke: var(--note);
    stroke-width: 3;
    opacity: 0.55;
  }
  .grip {
    fill: none;
    stroke: var(--note);
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.35;
  }
  .muted {
    fill: var(--note);
  }
  .order {
    fill: #000;
    stroke: var(--note);
  }
  .order-text {
    fill: #fff;
  }
  .changed {
    fill: none;
    stroke: #5dffb4;
    stroke-width: 4;
  }
  /* A note being played, while listening (US-16). */
  .ring {
    fill: none;
    stroke: #fff;
  }
  .here .ring {
    stroke-width: 5;
  }
  .glow {
    fill: none;
    stroke: #fff;
    stroke-width: 14;
    opacity: 0.3;
  }
  .elsewhere .ring {
    stroke-width: 2.5;
    opacity: 0.6;
  }
  .elsewhere .outside,
  .elsewhere text {
    opacity: 0.6;
  }
  .outside {
    fill: #a9a39f;
    stroke: var(--dark);
    stroke-dasharray: 4 3;
    stroke-width: 2;
  }
</style>
