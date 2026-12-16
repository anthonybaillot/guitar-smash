import workletUrl from './capture-worklet.js?url';

export interface Microphone {
  sampleRate: number;
  deviceId: string | undefined;
  /** The processing the browser actually applied, which can differ from what we asked for. */
  settings: MediaTrackSettings;
  stop: () => void;
}

/** Call from a click. `onhop` gets 512 samples, and how long they took to arrive in milliseconds. */
export async function openMicrophone(
  onhop: (samples: Float32Array, transitMs: number) => void,
  deviceId?: string,
): Promise<Microphone> {
  // Created before waiting for permission, because Safari ties sound to the click.
  const context = new AudioContext({ latencyHint: 'interactive' });
  let stream: MediaStream | undefined;
  try {
    void context.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        // These are designed for speech and distort or mute a guitar.
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    await context.audioWorklet.addModule(workletUrl);
    const capture = new AudioWorkletNode(context, 'capture', { numberOfOutputs: 0 });
    capture.port.onmessage = ({ data }: MessageEvent<{ samples: Float32Array; end: number }>) =>
      onhop(data.samples, Math.max(0, context.currentTime - data.end) * 1000);
    context.createMediaStreamSource(stream).connect(capture);
    await context.resume();
  } catch (error) {
    stream?.getTracks().forEach((track) => track.stop());
    void context.close();
    throw error;
  }
  const settings = stream.getAudioTracks()[0]!.getSettings();
  return {
    sampleRate: context.sampleRate,
    deviceId: settings.deviceId,
    settings,
    stop: () => {
      stream.getTracks().forEach((track) => track.stop());
      void context.close();
    },
  };
}
