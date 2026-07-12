function createAudioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  return AudioContext ? new AudioContext() : null;
}

export function createSoundEngine({ getTheme, isEnabled }) {
  let context = null;

  function getContext() {
    if (!isEnabled()) return null;
    context ??= createAudioContext();
    if (context?.state === "suspended") context.resume().catch(() => {});
    return context;
  }

  function tone({ frequency, endFrequency = frequency, delay = 0, duration = 0.12, type = "sine", volume = 0.08 }) {
    const audio = getContext();
    if (!audio) return;

    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function woodClick(delay = 0) {
    const audio = getContext();
    if (!audio) return;

    const duration = 0.07;
    const start = audio.currentTime + delay;
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }

    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 720;
    filter.Q.value = 1.8;
    gain.gain.setValueAtTime(0.11, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(start);
  }

  function playMove(player) {
    const theme = getTheme();
    if (theme === "cozy") {
      woodClick();
      tone({ frequency: player === 0 ? 145 : 178, endFrequency: 82, duration: 0.1, type: "sine", volume: 0.1 });
    } else if (theme === "arcade") {
      const note = player === 0 ? 294 : 392;
      tone({ frequency: note, duration: 0.065, type: "square", volume: 0.055 });
      tone({ frequency: note * 1.5, delay: 0.055, duration: 0.055, type: "square", volume: 0.035 });
    } else {
      tone({ frequency: player === 0 ? 760 : 920, endFrequency: player === 0 ? 260 : 340, duration: 0.15, type: "sawtooth", volume: 0.045 });
      tone({ frequency: player === 0 ? 1140 : 1320, endFrequency: 520, duration: 0.11, type: "sine", volume: 0.06 });
    }
  }

  function playWin(player) {
    const theme = getTheme();
    if (theme === "cozy") {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone({ frequency, delay: 0.12 + index * 0.11, duration: 0.42, type: "sine", volume: 0.085 });
      });
    } else if (theme === "arcade") {
      [262, 330, 392, 523, 659, 784].forEach((frequency, index) => {
        tone({ frequency, delay: 0.1 + index * 0.075, duration: 0.13, type: "square", volume: 0.045 });
      });
    } else {
      const root = player === 0 ? 277 : 330;
      [1, 1.25, 1.5, 2].forEach((ratio, index) => {
        tone({ frequency: root * ratio, endFrequency: root * ratio * 1.08, delay: 0.1 + index * 0.1, duration: 0.48, type: index % 2 ? "triangle" : "sawtooth", volume: 0.055 });
      });
      tone({ frequency: root / 2, endFrequency: root, delay: 0.08, duration: 0.75, type: "sine", volume: 0.09 });
    }
  }

  return { playMove, playWin };
}
