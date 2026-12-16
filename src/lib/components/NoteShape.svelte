<!-- Each role has its own shape as well as colour, so neither is needed alone. -->
<script lang="ts">
  import type { Role } from '../music/theory';

  let { role, x, y, r }: { role: Role | null; x: number; y: number; r: number } = $props();

  const hexagon = $derived(
    Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI / 3) * i;
      return `${x + r * 1.12 * Math.cos(angle)},${y + r * 1.12 * Math.sin(angle)}`;
    }).join(' '),
  );
</script>

{#if role === 'root'}
  <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={r * 0.28} fill="var(--root)" />
{:else if role === 'third'}
  <polygon points={hexagon} fill="var(--third)" />
{:else if role === 'fifth'}
  <circle cx={x} cy={y} {r} fill="var(--fifth)" />
  <circle cx={x} cy={y} r={r * 0.83} fill="none" stroke="var(--dark)" stroke-width="1.5" />
{:else if role === 'seventh'}
  <polygon
    points="{x},{y - r * 1.2} {x + r * 1.2},{y} {x},{y + r * 1.2} {x - r * 1.2},{y}"
    fill="var(--seventh)"
  />
{:else}
  <circle cx={x} cy={y} r={r * 0.9} fill="var(--note)" />
{/if}
