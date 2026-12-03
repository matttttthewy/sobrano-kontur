'use strict';

const demoVoice = {
  src: 'files/video-ai-voice-v2.m4a',
  duration: 404.788438,
  cue: { start: 136, end: 188 },
  wave: [
    10, 13, 10, 14, 15, 13, 20, 15, 16, 15, 10, 10, 13, 19, 17, 18, 17, 14, 16, 17, 15,
    11, 16, 7, 11, 8, 12, 14, 13, 13, 17, 17, 11, 12, 24, 23, 20, 19, 10, 22, 17, 16
  ]
};

function voiceTime(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

const demoVoiceLength = voiceTime(Math.round(demoVoice.duration));
const demoVoiceSummary = `Голосовое сообщение · ${demoVoiceLength}`;
