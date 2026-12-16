<script lang="ts">
  import { LAST_FRET, STRING_NAMES, type BoardNote } from '../music/guitar';
  import { pretty, type Role } from '../music/theory';
  import NoteShape from './NoteShape.svelte';

  interface Props {
    notes: BoardNote[];
    title: string;
    labels: 'names' | 'intervals' | 'none';
    highlights: Record<Role, boolean>;
    /** Pitch classes to ring, after a change of mode. */
    changed: number[];
    /** Show only the frets around the position, for small screens. */
    zoom: boolean;
    compact: boolean;
    /** Mirror the neck, with the nut on the right. */
    leftHanded: boolean;
    /** Shrink the board to fit this height, down to a readable minimum. */
    maxHeight: number;
  }
  let { notes, title, labels, highlights, changed, zoom, compact, leftHanded, maxHeight }: Props = $props();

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
    const frets = notes.filter((n) => n.inPosition).map((n) => n.fret);
    const low = Math.min(...frets);
    const span = Math.max(...frets) - low + 1;
    const fits = Math.floor((width - 2 * pad) / TOUCH);
    const count = Math.min(LAST_FRET + 1, Math.max(7, fits));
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
  // Faded notes first, so highlighted ones are drawn on top.
  const visible = $derived(
    notes
      .filter((n) => n.fret >= view.from && n.fret < view.from + view.count)
      .toSorted((a, b) => Number(a.inPosition) - Number(b.inPosition)),
  );

  const x = (fret: number) => {
    const place = fret - view.from + 0.5;
    return pad + (leftHanded ? view.count - place : place) * column;
  };
  /** The fret wire is on the side nearest the bridge. */
  const wire = (fret: number) => x(fret) + (leftHanded ? -column : column) / 2;
  const y = (string: number) => top + (5 - string) * row;
  const text = (n: BoardNote) =>
    labels === 'none' ? '' : pretty(labels === 'names' ? n.note.name : n.note.interval);
  const ROLE_NAMES: Record<Role, string> = { root: 'root', third: '3rd', fifth: '5th' };
  const describe = (n: BoardNote) =>
    `${n.fret ? `fret ${n.fret}` : 'open'} ${pretty(n.note.name)}` +
    (n.note.role ? ` (${ROLE_NAMES[n.note.role]})` : '');
  const roleOf = (n: BoardNote) => (n.note.role && highlights[n.note.role] ? n.note.role : null);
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
        {#each visible as n (`${n.string}-${n.fret}`)}
          {@const cx = x(n.fret)}
          {@const cy = y(n.string)}
          {#if n.inPosition}
            {@const role = roleOf(n)}
            <g data-note={n.note.name} data-role={role} data-string={n.string} data-fret={n.fret}>
              <NoteShape {role} x={cx} y={cy} r={radius} />
              {#if changed.includes(n.note.chroma)}
                <circle class="changed" {cx} {cy} r={radius * 1.12} />
              {/if}
              <text
                x={cx}
                y={cy + 0.5}
                font-size={Math.max(13, radius * 0.95)}
                fill={role === 'root' ? '#fff' : 'var(--dark)'}>{text(n)}</text
              >
            </g>
          {:else}
            <circle class="faded" {cx} {cy} r={radius * 0.68} />
            <text class="faded-text" x={cx} y={cy} font-size={Math.max(11, radius * 0.68)}>{text(n)}</text>
          {/if}
        {/each}
      </svg>
    {/if}
    <div class="sr-only">
      <p>{title}, from the lowest string:</p>
      <ul>
        {#each STRING_NAMES as name, s (name)}
          <li>
            {name} string: {notes
              .filter((n) => n.inPosition && n.string === s)
              .map(describe)
              .join(', ')}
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
  .changed {
    fill: none;
    stroke: #5dffb4;
    stroke-width: 4;
  }
</style>
