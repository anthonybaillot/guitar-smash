import '../fonts';
import '../app.css';
import { mount } from 'svelte';
import ListenTrial from './ListenTrial.svelte';

export default mount(ListenTrial, { target: document.getElementById('app')! });
