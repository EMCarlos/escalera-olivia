import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { NARRACION } from './narracion.mjs';
const RATE = process.argv[2] || '175';
const timing = {};
for (const [id, segs] of Object.entries(NARRACION)) {
  const text = segs.map(s => s[1]).join(' ');
  execFileSync('say', ['-v', 'Paulina', '-r', RATE, '-o', `/private/tmp/claude-501/s/736532238232/scratchpad/${id}.aiff`, text]);
  execFileSync('ffmpeg', ['-y','-loglevel','error','-i',`/private/tmp/claude-501/s/736532238232/scratchpad/${id}.aiff`,'-ar','44100','-ac','1','-af','loudnorm=I=-16:TP=-1.5:LRA=11',`assets/voice/${id}.wav`]);
  const d = parseFloat(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',`assets/voice/${id}.wav`]).toString());
  timing[id] = { dur: d, chars: segs.map(s => s[1].length) };
}
writeFileSync('src/timing.json', JSON.stringify(timing, null, 1));
console.log(Object.entries(timing).map(([k,v])=>k+':'+v.dur.toFixed(2)).join(' '), 'sum', Object.values(timing).reduce((a,b)=>a+b.dur,0).toFixed(1));
