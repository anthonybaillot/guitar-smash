import workletUrl from './capture-worklet.js?url';

export interface Microphone {
  sampleRate: number;
  deviceId: string | undefined;
  /** The processing the browser actually applied, which can differ from what we asked for. */
  settings: MediaTrackSettings;
  /** False if nothing but digital silence has arrived, which a working microphone never gives. */
  hasSound: () => boolean;
  /** Technical details for working out why there is no sound. */
  diagnosis: () => string;
  /** Call from a tap if the browser would not start sound by itself. */
  resume: () => void;
  stop: () => void;
}

/** Call from a click. `onhop` gets 512 samples, and how long they took to arrive in milliseconds. */
export async function openMicrophone(
  onhop: (samples: Float32Array, transitMs: number) => void,
  deviceId?: string,
): Promise<Microphone> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      // These are designed for speech and distort or mute a guitar.
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
  const track = stream.getAudioTracks()[0]!;
  // Created after the microphone is on, because turning it on changes the audio setup on iPhones
  // and can leave an earlier context silent.
  const context = new AudioContext({ latencyHint: 'interactive' });
  const stop = () => {
    track.stop();
    void context.close();
  };
  let hops = 0;
  let peak = 0;
  try {
    await context.audioWorklet.addModule(workletUrl);
    const capture = new AudioWorkletNode(context, 'capture');
    capture.port.onmessage = ({ data }: MessageEvent<{ samples: Float32Array; end: number }>) => {
      hops++;
      for (const sample of data.samples) peak = Math.max(peak, Math.abs(sample));
      onhop(data.samples, Math.max(0, context.currentTime - data.end) * 1000);
    };
    // Some browsers only run audio code that leads to the speakers, so connect it, but muted.
    const muted = context.createGain();
    muted.gain.value = 0;
    context.createMediaStreamSource(stream).connect(capture).connect(muted).connect(context.destination);
    // Not awaited: without a tap, some browsers leave this waiting forever.
    void context.resume();
  } catch (error) {
    stop();
    throw error;
  }
  const settings = track.getSettings();
  return {
    sampleRate: context.sampleRate,
    deviceId: settings.deviceId,
    settings,
    hasSound: () => peak > 0,
    diagnosis: () =>
      `context ${context.state} ${context.sampleRate} Hz at ${context.currentTime.toFixed(1)} s, ` +
      `track ${track.readyState}${track.muted ? ' muted' : ''}${track.enabled ? '' : ' disabled'} ` +
      `${settings.sampleRate ?? '?'} Hz, pieces ${hops}, peak ${peak.toFixed(5)}`,
    resume: () => void context.resume(),
    stop,
  };
}
