import '../fonts';
import '../app.css';
import { mount } from 'svelte';
import MicTrial from './MicTrial.svelte';

export default mount(MicTrial, { target: document.getElementById('app')! });
