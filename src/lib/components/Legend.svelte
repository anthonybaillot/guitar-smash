<script lang="ts">
  import { LEGEND } from '../help';
  import NoteShape from './NoteShape.svelte';
</script>

<ul class="legend">
  {#each LEGEND as { role, text } (text)}
    <li>
      <svg width="24" height="24" aria-hidden="true">
        {#if role}<NoteShape {role} x={12} y={12} r={8.5} />{:else}<circle cx="12" cy="12" r="8" class="faded-key" />{/if}
      </svg>
      {text}
    </li>
  {/each}
</ul>
