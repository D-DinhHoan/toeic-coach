import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from kokoro_onnx import Kokoro
from misaki import en, espeak

HOME = Path(sys.argv[1])
REPO = Path(__file__).resolve().parent.parent
OUT = REPO / "content" / "exams" / "audio"
CACHE = HOME / "clips"
LETTERS = REPO / "scripts" / "letters"
RATE = 24000
SPEED = 0.92
torch.set_num_threads(1)
options = ort.SessionOptions()
options.intra_op_num_threads = 2
options.enable_cpu_mem_arena = False
options.add_session_config_entry("session.intra_op.allow_spinning", "0")
session = ort.InferenceSession(str(HOME / "models/kokoro-v1.0.onnx"), options, providers=["CPUExecutionProvider"])
kokoro = Kokoro.from_session(session, str(HOME / "models/voices-v1.0.bin"))


g2p = {k: en.G2P(trf=False, british=b, fallback=espeak.EspeakFallback(british=b)) for k, b in (("a", False), ("b", True))}


SAY = {
    "Achebe": "əʧˈAbA", "Aoki": "ɑˈOki", "Duarte": "dwˈɑɹtA", "Hwang": "hwˈɑŋ", "IT": "ˌItˈi", "Keogh": "kˈiO", "Mateus": "mətˈAəs",
    "Moreau": "məɹˈO", "Nkemelu": "ənkəmˈɛlu", "Okafor": "Okˈɑfɔɹ", "Osei": "OsˈA", "Pavel": "pˈɑvᵊl", "Pilar": "pilˈɑɹ",
    "Reyes": "ɹˈAəs", "Tours": "tˈʊɹz", "payroll": "pˈAɹˌOl",
}
BRITISH = (("ɑɹ", "ɑ"), ("ɑ", "ɑː"), ("ɔɹ", "ɔː"), ("ʊɹ", "ʊə"), ("O", "Q"))
DIGITS = "oh one two three four five six seven eight nine".split()


def say(word, british):
    sounds = SAY[word]
    for us, uk in BRITISH if british else ():
        sounds = sounds.replace(us, uk)
    return f"[{word}](/{sounds}/)"


def spoken(text, british):
    text = re.sub(rf"\b({'|'.join(SAY)})\b", lambda m: say(m[1], british), text)
    text = re.sub(r"\b(\d{3})-(\d{4})\b", lambda m: ", ".join(" ".join(DIGITS[int(d)] for d in part) for part in m.groups()), text)
    text = re.sub(r"(\d):00", r"\1", text)
    text = re.sub(r"(\d):0(\d)", r"\1 oh \2", text)
    return re.sub(r"(\d):(\d\d)", r"\1 \2", text)


def trim(wave):
    loud = np.flatnonzero(np.abs(wave) > 0.012 * np.abs(wave).max())
    return wave[max(0, loud[0] - RATE // 25):loud[-1] + RATE // 10]


def speak(text, voice):
    sounds, _ = g2p[voice[0]](spoken(text, voice[0] == "b"))
    wave, _ = kokoro.create(sounds, voice=voice, speed=SPEED, is_phonemes=True)
    wave = trim(wave)
    level = np.sqrt(np.mean(wave[np.abs(wave) > 0.05 * np.abs(wave).max()] ** 2))
    return wave * min(0.13 / level, 0.95 / np.abs(wave).max())


def encode(wave):
    wave = np.concatenate([np.zeros(RATE // 20), wave, np.zeros(RATE // 20)]).astype(np.float32)
    return subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "48k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"], input=wave.tobytes(), capture_output=True, check=True).stdout


def mp3(text, voice):
    option = re.match(r"([A-D])\. (.+)", text)
    if option:
        return (LETTERS / f"{voice}-{option[1]}.mp3").read_bytes() + mp3(option[2], voice)
    file = CACHE / (hashlib.sha1(f"{voice}|{SPEED}|{text}".encode()).hexdigest() + ".mp3")
    if not file.exists():
        file.write_bytes(encode(speak(text, voice)))
    return file.read_bytes()


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    packs = json.loads(subprocess.run(["node", str(REPO / "scripts/exam-lines.mjs")], capture_output=True, check=True).stdout)
    for name in sys.argv[2:] or packs:
        index, body = {}, b""
        for key, line in packs[name].items():
            data = mp3(line["text"], line["voice"])
            index[key] = [len(body), len(data)]
            body += data
        (OUT / name).parent.mkdir(parents=True, exist_ok=True)
        (OUT / f"{name}.bin").write_bytes(json.dumps(index, ensure_ascii=False).encode() + b"\n" + body)
        print(name, len(index), "clip", round(len(body) / 6000 / 60, 1), "phút", flush=True)
