#!/usr/bin/env node
// Вырезает из geosite.dat / geoip.dat только нужные коды и пишет маленький файл.
// Оба формата — protobuf-список (GeoSiteList / GeoIPList): поле 1 повторяется,
// у каждой записи первое поле — код (country_code). Записи копируются байт в байт,
// поэтому формат не меняется и пересобирать ничего не нужно.
//
// node geo-slim.mjs <вход.dat> <выход.dat> <код> [код ...]
// пример: node geo-slim.mjs geosite.dat geosite-slim.dat category-ru private

import { readFileSync, writeFileSync } from 'node:fs';

function readVarint(buf, pos) {
  let result = 0;
  let shift = 0;
  for (;;) {
    if (pos >= buf.length) throw new Error(`varint обрывается на ${pos}`);
    const byte = buf[pos++];
    result += (byte & 0x7f) * 2 ** shift;
    if ((byte & 0x80) === 0) return [result, pos];
    shift += 7;
    if (shift > 49) throw new Error(`слишком длинный varint на ${pos}`);
  }
}

function entryCode(entry) {
  if (entry[0] !== 0x0a) throw new Error('у записи первое поле не country_code');
  const [len, start] = readVarint(entry, 1);
  return entry.subarray(start, start + len).toString('utf8');
}

const [input, output, ...codes] = process.argv.slice(2);
if (!input || !output || codes.length === 0) {
  console.error('node geo-slim.mjs <вход.dat> <выход.dat> <код> [код ...]');
  process.exit(2);
}

const wanted = new Set(codes.map((c) => c.toUpperCase()));
const buf = readFileSync(input);
const kept = [];
const found = new Set();
let total = 0;

let pos = 0;
while (pos < buf.length) {
  const entryStart = pos;
  if (buf[pos] !== 0x0a) throw new Error(`ожидалось поле 1 на ${pos}, а там 0x${buf[pos].toString(16)}`);
  const [len, bodyStart] = readVarint(buf, pos + 1);
  const end = bodyStart + len;
  if (end > buf.length) throw new Error(`запись на ${pos} выходит за конец файла`);
  total++;
  const code = entryCode(buf.subarray(bodyStart, end)).toUpperCase();
  if (wanted.has(code)) {
    kept.push(buf.subarray(entryStart, end));
    found.add(code);
  }
  pos = end;
}

const missing = [...wanted].filter((c) => !found.has(c));
if (missing.length > 0) {
  console.error(`нет в ${input}: ${missing.join(', ')}`);
  process.exit(1);
}

const out = Buffer.concat(kept);
writeFileSync(output, out);
console.log(`${input}: ${total} кодов, ${buf.length} байт → ${output}: ${[...found].join(', ')}, ${out.length} байт`);
