#!/usr/bin/env python3
"""
Generates realistic telephony-filtered (300Hz-3400Hz, 8kHz mono 16-bit WAV)
call audio fixtures committed in public/audio/ so Docker runs 100% offline
with zero external TTS dependencies.
"""

import math
import pathlib
import struct
import subprocess
import tempfile
import wave

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
SAMPLE_RATE = 8000


def apply_telephony_filter(samples: list[int]) -> list[int]:
    """Simple first-order high-pass (~300Hz) + low-pass (~3200Hz) phone line filter."""
    if not samples:
        return samples

    # High-pass RC filter at ~300Hz
    dt = 1.0 / SAMPLE_RATE
    rc_hp = 1.0 / (2.0 * math.pi * 300.0)
    alpha_hp = rc_hp / (rc_hp + dt)

    hp_out: list[float] = [0.0] * len(samples)
    prev_x = 0.0
    prev_y = 0.0
    for i, x_int in enumerate(samples):
        x = float(x_int)
        y = alpha_hp * (prev_y + x - prev_x)
        hp_out[i] = y
        prev_x = x
        prev_y = y

    # Low-pass RC filter at ~3000Hz
    rc_lp = 1.0 / (2.0 * math.pi * 3000.0)
    alpha_lp = dt / (rc_lp + dt)
    lp_out: list[int] = [0] * len(samples)
    prev_lp = 0.0
    for i, x in enumerate(hp_out):
        y = prev_lp + alpha_lp * (x - prev_lp)
        prev_lp = y
        # Slight telephony presence boost with soft clipping
        val = int(max(-30000, min(30000, y * 1.18)))
        lp_out[i] = val

    return lp_out


def synthesize_ring_intro(duration_sec: float = 0.9) -> list[int]:
    """Short Indian dual-tone ring + pickup click before caller speaks."""
    n = int(SAMPLE_RATE * duration_sec)
    out = [0] * n
    ring_end = int(SAMPLE_RATE * 0.55)
    for i in range(ring_end):
        t = i / SAMPLE_RATE
        # Dual 400Hz + 450Hz telephony ring tone
        s = 0.22 * (math.sin(2 * math.pi * 400 * t) + math.sin(2 * math.pi * 450 * t))
        out[i] = int(s * 14000)
    return out


def generate_wav(voice: str, rate: int, text: str, output_path: pathlib.Path) -> float:
    with tempfile.TemporaryDirectory() as tmp:
        aiff_path = pathlib.Path(tmp) / "raw.aiff"
        pcm_path = pathlib.Path(tmp) / "raw.wav"

        subprocess.run(
            ["say", "-v", voice, "-r", str(rate), "-o", str(aiff_path), text],
            check=True,
        )
        subprocess.run(
            [
                "afconvert",
                "-f",
                "WAVE",
                "-d",
                f"LEI16@{SAMPLE_RATE}",
                "-c",
                "1",
                str(aiff_path),
                str(pcm_path),
            ],
            check=True,
        )

        with wave.open(str(pcm_path), "rb") as wf:
            frames = wf.readframes(wf.getnframes())
            raw_samples = list(struct.unpack(f"<{len(frames) // 2}h", frames))

    filtered = apply_telephony_filter(raw_samples)
    combined = synthesize_ring_intro(0.85) + filtered

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(output_path), "wb") as out_wf:
        out_wf.setnchannels(1)
        out_wf.setsampwidth(2)
        out_wf.setframerate(SAMPLE_RATE)
        out_wf.writeframes(struct.pack(f"<{len(combined)}h", *combined))

    return len(combined) / SAMPLE_RATE


def main() -> None:
    clips = [
        (
            "Lekha",
            168,
            "हेलो, मैं टेलीकॉम डिपार्टमेंट और मुंबई साइबर क्राइम ब्रांच से बोल रहा हूँ। "
            "आपके आधार कार्ड से एक इलीगल पार्सल पकड़ा गया है और आपके खिलाफ डिजिटल अरेस्ट वारंट निकला है। "
            "केस बंद करने के लिए अभी तुरंत पचास हजार रुपये वेरिफिकेशन अकाउंट में ट्रांसफर कीजिए।",
            AUDIO_DIR / "scam-call-digital-arrest.wav",
        ),
        (
            "Lekha",
            168,
            "नमस्ते, मैं बिजली विभाग से अधिकारी शर्मा बोल रहा हूँ। "
            "आपका पिछला बिजली बिल अपडेट नहीं हुआ है, आज रात साढ़े नौ बजे आपकी बिजली कट जाएगी। "
            "कनेक्शन बचाने के लिए अभी क्विक सपोर्ट ऐप डाउनलोड कीजिए और नौ अंकों का कोड बताइए।",
            AUDIO_DIR / "scam-call-bijli-cutoff.wav",
        ),
        (
            "Lekha",
            165,
            "नमस्ते पापा, मैं रोहन बोल रहा हूँ। आज शाम छह बजे चाय पर घर आ रहा हूँ। "
            "अपनी शाम की दवाई समय पर ले लेना, मिलते हैं।",
            AUDIO_DIR / "call-benign-family.wav",
        ),
    ]

    for voice, rate, text, path in clips:
        dur = generate_wav(voice, rate, text, path)
        size_kb = path.stat().st_size / 1024.0
        print(f"Generated {path.name}: {dur:.2f}s ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
