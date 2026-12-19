"""Generate the original Cliff Dash audio sprite (Python stdlib + ffmpeg).
The starts/durations match MEDIA_CLIPS in dist/index.html. No samples are used.
"""
import array
import math
import subprocess
import tempfile
import wave
from pathlib import Path

RATE = 24000
ROOT = Path(__file__).resolve().parents[1]
samples = [0.0] * (8 * RATE)

def tone(start, duration, points, shape="sine", amplitude=.1, attack=.012):
    phase = 0.0
    j = 0
    for i in range(round(duration * RATE)):
        t = i / RATE
        while j + 1 < len(points) - 1 and t > points[j + 1][0]:
            j += 1
        a, f = points[j]
        b, g = points[min(j + 1, len(points) - 1)]
        fraction = min(1., max(0., (t-a)/(b-a))) if b > a else 0
        freq = f * (g/f) ** fraction
        phase += 2 * math.pi * freq / RATE
        waveform = math.sin(phase)
        if shape == "triangle":
            waveform = (2/math.pi) * math.asin(waveform)
        attack_len = min(attack, duration * .3)
        if t < attack_len:
            env = t / attack_len
        elif t < duration * .48:
            env = 1 - .26 * (t-attack_len)/(duration*.48-attack_len)
        else:
            env = .74 * max(0, (duration-t)/(duration*.52)) ** 2.4
        samples[round(start*RATE)+i] += waveform * amplitude * env

def mix(base, delay, duration, points, shape, amplitude, attack=.012):
    tone(base+delay, duration, points, shape, amplitude, attack)

mix(0,0,.15,[(0,310),(.075,480),(.15,555)],"triangle",.11)
mix(0,.12,.22,[(0,525),(.11,785),(.22,660)],"sine",.10)
mix(1,0,.16,[(0,480),(.09,710),(.16,610)],"triangle",.09)
mix(2,0,.29,[(0,125),(.055,385),(.11,172),(.18,255),(.29,98)],"triangle",.15)
mix(2,.018,.19,[(0,435),(.055,170),(.19,86)],"sine",.08)
curve=[(0,430),(.07,905),(.13,1120)]
for i in range(1,20):
    progress=i/19
    curve.append((.13+.95*progress,1120*(125/1120)**progress*(1.075 if i%2==0 else .925)))
mix(3,0,1.08,curve,"triangle",.14,.035)
mix(3,.035,1.045,[(0 if i==0 else t-.035,f*1.98) for i,(t,f) in enumerate(p for p in curve if p[0]>=.07)],"sine",.036,.025)
mix(5,0,.22,[(0,270),(.06,78),(.22,48)],"sine",.16)
mix(5,.12,.22,[(0,335),(.09,260),(.22,215)],"triangle",.075)
mix(5,.32,.33,[(0,265),(.12,180),(.33,120)],"triangle",.075)
for i,hz in enumerate((392,494,587,784)):
    mix(6.5,i*.12,.2,[(0,hz),(.2,hz)],"triangle",.105)
mix(6.5,.48,.37,[(0,988),(.1,1047),(.37,1047)],"sine",.12)
peak=max(abs(s) for s in samples)
pcm=array.array("h",(round(s/peak*.53*32767) for s in samples))
target=ROOT/"dist/sounds/cartoon-sprite.mp3"
target.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/"sprite.wav"
    with wave.open(str(path),"wb") as w:
        w.setparams((1,2,RATE,len(pcm),"NONE","not compressed"))
        w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-codec:a","libmp3lame","-b:a","48k",str(target)],check=True)
print(f"Created {target} ({target.stat().st_size} bytes)")
