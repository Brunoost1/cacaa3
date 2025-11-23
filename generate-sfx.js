// generate-sfx.js (versão ES Module corrigida para Windows)

import fs from "node:fs";
import path from "node:path";

// Corrige __dirname no Windows
let __dirname = path.dirname(new URL(import.meta.url).pathname);
if (/^\/[A-Z]:\//i.test(__dirname)) {
  __dirname = __dirname.slice(1);
}

console.log("USANDO DIRETÓRIO:", __dirname);

// ==============================================
const SAMPLE_RATE = 44100;
// ==============================================

// Gera uma onda senoidal simples
function generateTone(freq, durationSec, volume = 0.5) {
  const totalSamples = Math.floor(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    samples[i] = Math.sin(2 * Math.PI * freq * t) * volume;
  }

  // fade in/out 20ms
  const fadeSamples = Math.floor(0.02 * SAMPLE_RATE);
  for (let i = 0; i < fadeSamples; i++) {
    const fadeInFactor = i / fadeSamples;
    const fadeOutFactor = (fadeSamples - i) / fadeSamples;
    samples[i] *= fadeInFactor;
    samples[totalSamples - 1 - i] *= fadeOutFactor;
  }

  return samples;
}

function concatSamples(segments) {
  const totalLength = segments.reduce((acc, seg) => acc + seg.length, 0);
  const result = new Float32Array(totalLength);
  let offset = 0;
  for (const seg of segments) {
    result.set(seg, offset);
    offset += seg.length;
  }
  return result;
}

function silence(durationSec) {
  const totalSamples = Math.floor(SAMPLE_RATE * durationSec);
  return new Float32Array(totalSamples);
}

function writeWavPCM16(filePath, samples) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (SAMPLE_RATE * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const headerSize = 44;
  const buffer = Buffer.alloc(headerSize + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);

  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = headerSize;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(s * 32767), offset);
    offset += 2;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
  console.log(`🎵 Gerado: ${filePath}`);
}

// ==============================================
// GERA OS SONS
// ==============================================
function main() {
  const assetsDir = path.join(__dirname, "public/assets");

  console.log("Gerando assets em:", assetsDir);

  fs.mkdirSync(assetsDir, { recursive: true });

  const success = concatSamples([
    generateTone(880, 0.12, 0.5),
    silence(0.04),
    generateTone(1200, 0.18, 0.55),
  ]);
  writeWavPCM16(path.join(assetsDir, "success.wav"), success);

  const error = concatSamples([
    generateTone(220, 0.18, 0.6),
    silence(0.03),
    generateTone(260, 0.14, 0.45),
  ]);
  writeWavPCM16(path.join(assetsDir, "error.wav"), error);

  const iaPing = concatSamples([
    generateTone(1400, 0.12, 0.5),
    generateTone(1800, 0.10, 0.4),
  ]);
  writeWavPCM16(path.join(assetsDir, "ia_ping.wav"), iaPing);
}

main();
