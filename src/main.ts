import './fonts';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app')! });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Without it the app still works, but only online.
  navigator.serviceWorker.register('./sw.js').catch(console.warn);
}
