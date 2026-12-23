"""Voice every line of script.json that is new or reworded, trim it to the style's pace, then transcribe it.
   python3 voice.py            new and reworded lines only
   python3 voice.py 07 12      force these lines again
   python3 voice.py --trim     redo trim + transcript, no generation: after a pace change in style.json, or after copying vo/raw/ from an earlier video
Writes vo/raw/<id>.wav (as generated), vo/wav/<id>.wav (trimmed, what ships), vo/said.json (text behind each take),
vo/words.json ([[word, start, end], ...] per line, used for word cues). Prints the words the transcript lacks. Errors from the voice model go to vo/log.txt."""
import json, os, re, subprocess, sys
HOME = os.path.expanduser('~/tools/voice-clone')
S = json.load(open('script.json')); L = [x for x in (S['lines'] if isinstance(S, dict) else S) if x.get('say')]
V = json.load(open('style.json'))['voice']
if len(sys.argv) > 1 and sys.argv[1] == '--transcribe':
    from faster_whisper import WhisperModel
    NUM = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand percent'.split())   # heard as digits
    m = WhisperModel('small.en', device='cpu', compute_type='int8')
    norm = lambda t: re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ').replace("'", '')).split()
    words = json.load(open('vo/words.json')) if os.path.exists('vo/words.json') else {}
    for x in L:
        if x['id'] not in sys.argv[2:]: continue
        segs, info = m.transcribe(f"vo/wav/{x['id']}.wav", word_timestamps=True)
        words[x['id']] = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for s in segs for w in s.words]
        heard = ' '.join(w[0] for w in words[x['id']]); miss = [w for w in norm(x['say']) if w not in norm(heard) and not (w in NUM and re.search(r'\d', heard))]
        print(f"{x['id']} {info.duration:5.1f}s" + (f"  MISSING {miss}\n     heard: {heard}" if miss else '  ok'))
    json.dump(words, open('vo/words.json', 'w')); sys.exit()
os.makedirs('vo/raw', exist_ok=True); os.makedirs('vo/wav', exist_ok=True)
said = json.load(open('vo/said.json')) if os.path.exists('vo/said.json') else {}
args = sys.argv[1:]; trim_only = args == ['--trim']; ids = {x['id'] for x in L}
if bad := [a for a in args if a != '--trim' and a not in ids]: sys.exit(f'no such spoken line: {bad}')
todo = {} if trim_only else {x['id']: x['say'] for x in L if x['id'] in args or (not args and (said.get(x['id']) != x['say'] or not os.path.exists(f"vo/raw/{x['id']}.wav")))}
if todo:
    print(f"generating {len(todo)} of {len(L)} lines", flush=True)
    json.dump(todo, open('vo/todo.json', 'w'))
    subprocess.check_call([f'{HOME}/.venv/bin/python', f'{HOME}/say.py', '--ref', os.path.join(HOME, V.get('ref', 'prep/ref/A.wav')), '--exaggeration', str(V['exaggeration']), '--cfg', str(V['cfg']),
        '--lines', 'vo/todo.json', '--outdir', 'vo/raw'], stderr=open('vo/log.txt', 'w'), env={**os.environ, 'PYTORCH_ENABLE_MPS_FALLBACK': '1'})
    said.update(todo); json.dump(said, open('vo/said.json', 'w'))
done = [x['id'] for x in L if os.path.exists(f"vo/raw/{x['id']}.wav")] if trim_only else list(todo)
if trim_only:   # takes copied from an earlier video count as voiced
    said.update({x['id']: x['say'] for x in L if x['id'] in done and x['id'] not in said}); json.dump(said, open('vo/said.json', 'w'))
for i in done:   # the voice model leaves silences of up to 5 s inside a line; cap each at `pause` seconds, then speed up at the same pitch
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', f'vo/raw/{i}.wav', '-af',
        f"silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=-1:stop_duration={V['pause']+.05}:stop_threshold=-40dB:stop_silence={V['pause']},atempo={V['tempo']}", f'vo/wav/{i}.wav'])
if done: subprocess.check_call([f'{HOME}/.prep/bin/python', __file__, '--transcribe', *done])
else: print('every line is already voiced')
