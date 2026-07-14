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

  function playBulletPickup(player) {
    const theme = getTheme();
    if (theme === "cozy") {
      woodClick();
      [523, 659, 880].forEach((frequency, index) => {
        tone({ frequency, delay: 0.04 + index * 0.085, duration: 0.28, type: "sine", volume: 0.07 });
      });
    } else if (theme === "arcade") {
      [220, 330, 440, 660].forEach((frequency, index) => {
        tone({ frequency, delay: index * 0.055, duration: 0.09, type: "square", volume: 0.04 });
      });
    } else {
      const root = player === 0 ? 620 : 740;
      [1, 1.5, 2].forEach((ratio, index) => {
        tone({ frequency: root * ratio, endFrequency: root * ratio * 1.3, delay: index * 0.06, duration: 0.3, type: "triangle", volume: 0.055 });
      });
    }
  }

  function playBulletLaunch(player) {
    const theme = getTheme();
    if (theme === "cozy") {
      woodClick();
      tone({ frequency: player === 0 ? 240 : 285, endFrequency: 720, duration: 0.52, type: "triangle", volume: 0.06 });
    } else if (theme === "arcade") {
      tone({ frequency: 165, endFrequency: 880, duration: 0.42, type: "square", volume: 0.045 });
      tone({ frequency: 110, endFrequency: 440, delay: 0.04, duration: 0.38, type: "square", volume: 0.025 });
    } else {
      tone({ frequency: 130, endFrequency: 980, duration: 0.6, type: "sawtooth", volume: 0.045 });
      tone({ frequency: 260, endFrequency: 1560, delay: 0.04, duration: 0.52, type: "sine", volume: 0.06 });
    }
  }

  function playBulletExplosion(removedPlayer) {
    const theme = getTheme();
    const volume = removedPlayer === null ? 0.065 : 0.09;
    if (theme === "cozy") {
      woodClick();
      woodClick(0.035);
      tone({ frequency: 150, endFrequency: 58, duration: 0.32, type: "sine", volume });
    } else if (theme === "arcade") {
      [120, 90, 65].forEach((frequency, index) => {
        tone({ frequency, endFrequency: 38, delay: index * 0.045, duration: 0.2, type: "square", volume: volume * 0.65 });
      });
    } else {
      tone({ frequency: 190, endFrequency: 38, duration: 0.48, type: "sawtooth", volume: volume * 0.75 });
      tone({ frequency: 95, endFrequency: 32, delay: 0.025, duration: 0.55, type: "sine", volume });
    }
  }

  function playJumble(player) {
    const theme = getTheme();
    const wave = theme === "arcade" ? "square" : theme === "cozy" ? "triangle" : "sawtooth";
    const volume = theme === "arcade" ? 0.035 : 0.05;
    [180, 270, 405, 610, 920].forEach((frequency, index) => {
      tone({
        frequency: frequency * (player === 0 ? 1 : 1.08),
        endFrequency: frequency * 1.8,
        delay: index * 0.095,
        duration: 0.46,
        type: wave,
        volume,
      });
    });
    [980, 760, 540, 360].forEach((frequency, index) => {
      tone({ frequency, endFrequency: frequency * 0.72, delay: 0.58 + index * 0.11, duration: 0.38, type: "sine", volume: 0.045 });
    });
  }

  function playJumbleLand() {
    const theme = getTheme();
    if (theme === "cozy") woodClick();
    [392, 523, 659].forEach((frequency, index) => {
      tone({ frequency, delay: index * 0.06, duration: 0.22, type: theme === "arcade" ? "square" : "triangle", volume: 0.045 });
    });
  }

  function playTornado(durationMs = 2500) {
    const audio = getContext();
    if (!audio) return () => {};

    const duration = Math.max(0.35, durationMs / 1000);
    const start = audio.currentTime;
    const end = start + duration;
    const bufferDuration = 0.6;
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * bufferDuration), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      const envelope = 0.72 + Math.sin(index / 97) * 0.28;
      samples[index] = (Math.random() * 2 - 1) * envelope;
    }

    const wind = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    const lfo = audio.createOscillator();
    const lfoDepth = audio.createGain();
    wind.buffer = buffer;
    wind.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(420, start);
    filter.frequency.exponentialRampToValueAtTime(1280, start + duration * 0.38);
    filter.frequency.exponentialRampToValueAtTime(560, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + Math.min(0.18, duration * 0.16));
    gain.gain.setValueAtTime(0.12, Math.max(start + 0.18, end - 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    lfo.type = "sine";
    lfo.frequency.value = 5.4;
    lfoDepth.gain.value = 260;
    lfo.connect(lfoDepth).connect(filter.frequency);
    wind.connect(filter).connect(gain).connect(audio.destination);
    wind.start(start);
    lfo.start(start);
    wind.stop(end + 0.03);
    lfo.stop(end + 0.03);

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      const now = audio.currentTime;
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        wind.stop(now + 0.1);
        lfo.stop(now + 0.1);
      } catch {
        // The scheduled sources may already have ended with the animation.
      }
    };
  }

  return {
    playMove,
    playWin,
    playBulletPickup,
    playBulletLaunch,
    playBulletExplosion,
    playJumble,
    playJumbleLand,
    playTornado,
  };
}
