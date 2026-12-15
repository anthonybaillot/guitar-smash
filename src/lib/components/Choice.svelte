<script lang="ts" generics="T extends string | number">
  interface Option {
    value: T;
    label: string;
  }
  interface Props {
    legend: string;
    options: Option[];
    value: T;
    onchoose: (value: T) => void;
  }
  let { legend, options, value, onchoose }: Props = $props();
</script>

<fieldset>
  <legend>{legend}</legend>
  <div class="row">
    {#each options as option (option.value)}
      <button
        type="button"
        aria-pressed={option.value === value}
        onclick={() => onchoose(option.value)}>{option.label}</button
      >
    {/each}
  </div>
</fieldset>
