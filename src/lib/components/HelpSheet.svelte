<script lang="ts">
  import { GLOSSARY } from '../help';
  import Legend from './Legend.svelte';

  let { ontour, onclose }: { ontour: () => void; onclose: () => void } = $props();
  let dialog: HTMLDialogElement;
  $effect(() => {
    dialog.showModal();
  });
</script>

<dialog bind:this={dialog} class="sheet" aria-labelledby="help-title" onclose={onclose}>
  <div class="sheet-head">
    <h2 id="help-title">Help</h2>
    <button type="button" class="round" aria-label="Close help" onclick={() => dialog.close()}>✕</button>
  </div>
  <button type="button" class="primary wide" onclick={ontour}>Take the tour again</button>
  <h3>What the shapes mean</h3>
  <Legend />
  <h3>Words explained</h3>
  <dl>
    {#each GLOSSARY as { term, meaning } (term)}
      <dt>{term}</dt>
      <dd>{meaning}</dd>
    {/each}
  </dl>
  <h3>In each panel</h3>
  <p>Tap <b>About these</b> at the top of a panel for a note on each of its controls.</p>
</dialog>
