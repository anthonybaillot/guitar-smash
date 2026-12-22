import '../fonts';
import '../app.css';
import { mount } from 'svelte';
import SoundTrial from './SoundTrial.svelte';

export default mount(SoundTrial, { target: document.getElementById('app')! });
