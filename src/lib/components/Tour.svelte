<!-- A few steps that point at the real controls. Can be left at any point (ADR-0013). -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { TourStep } from '../help';
  import Legend from './Legend.svelte';

  interface Props {
    steps: { step: TourStep; find: () => Element[] }[];
    onclose: () => void;
  }
  let { steps, onclose }: Props = $props();

  let index = $state(0);
  let dialog: HTMLDialogElement;
  let bubble = $state<HTMLElement>();
  let spot = $state({ left: 0, top: 0, width: 0, height: 0 });
  let place = $state('');
  const current = $derived(steps[index]!);
  const last = $derived(index === steps.length - 1);

  async function measure() {
    await tick();
    const boxes = current.find().map((el) => el.getBoundingClientRect());
    if (!boxes.length || !bubble) return;
    const pad = 5;
    const left = Math.min(...boxes.map((b) => b.left)) - pad;
    const top = Math.min(...boxes.map((b) => b.top)) - pad;
    const right = Math.max(...boxes.map((b) => b.right)) + pad;
    const bottom = Math.max(...boxes.map((b) => b.bottom)) + pad;
    spot = { left, top, width: right - left, height: bottom - top };
    // Beside the spotlight where there is room, otherwise along the bottom over the board.
    const gap = 12;
    const height = bubble.offsetHeight;
    const width = Math.min(420, innerWidth - 24);
    const x = Math.max(12, Math.min(innerWidth - width - 12, (left + right) / 2 - width / 2));
    let y: string;
    if (innerHeight - bottom - gap >= height) y = `top: ${bottom + gap}px`;
    else if (top - gap >= height) y = `bottom: ${innerHeight - top + gap}px`;
    else y = 'bottom: 12px';
    place = `left: ${x}px; width: ${width}px; ${y}`;
  }

  $effect(() => {
    dialog.showModal();
  });
  $effect(() => {
    void index;
    measure();
    bubble?.focus();
  });
</script>

<svelte:window onresize={measure} />

<dialog
  bind:this={dialog}
  class="tour"
  aria-labelledby="tour-title"
  onclose={onclose}
>
  <div class="spot" style:left="{spot.left}px" style:top="{spot.top}px" style:width="{spot.width}px" style:height="{spot.height}px"></div>
  <div class="bubble" bind:this={bubble} style={place} tabindex="-1">
    <h2 id="tour-title">{current.step.title}</h2>
    <p>{current.step.text}</p>
    {#if current.step.legend}<Legend />{/if}
    <div class="foot">
      <span class="count">{index + 1} of {steps.length}</span>
      {#if index}
        <button type="button" onclick={() => index--}>Back</button>
      {:else}
        <button type="button" class="link" onclick={() => dialog.close()}>Skip tour</button>
      {/if}
      <button type="button" class="primary" onclick={() => (last ? dialog.close() : index++)}>
        {last ? 'Done' : 'Next'}
      </button>
    </div>
  </div>
</dialog>
