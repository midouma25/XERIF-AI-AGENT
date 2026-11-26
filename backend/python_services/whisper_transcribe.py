import argparse
import json
import os
import sys

# توجيه ذاكرة التخزين المؤقت لنماذج HuggingFace/Whisper إلى القرص E
DEFAULT_CACHE_DIR = r"E:\XERIF-AI AGENT\models\whisper"
os.environ.setdefault("HF_HOME", DEFAULT_CACHE_DIR)

from faster_whisper import WhisperModel


def transcribe(audio_path: str, model_size: str, language: str, cache_dir: str):
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    os.makedirs(cache_dir, exist_ok=True)

    # محاولة التشغيل على كرت الشاشة RTX 2060 SUPER أولاً، ثم المعالج كبديل آمن
    try:
        model = WhisperModel(
            model_size,
            device="cuda",
            compute_type="float16",
            download_root=cache_dir,
        )
        active_device = "cuda (RTX 2060 SUPER)"
    except Exception:
        model = WhisperModel(
            model_size,
            device="cpu",
            compute_type="int8",
            download_root=cache_dir,
        )
        active_device = "cpu (int8)"

    lang_arg = None if language in ("auto", "", None) else language

    segments, info = model.transcribe(
        audio_path,
        language=lang_arg,
        beam_size=5,
        vad_filter=True,
    )

    transcript_parts = [seg.text.strip() for seg in segments if seg.text.strip()]
    full_text = " ".join(transcript_parts).strip()

    return {
        "success": True,
        "text": full_text,
        "language": info.language,
        "languageProbability": round(float(info.language_probability), 3),
        "durationSeconds": round(float(info.duration), 2),
        "device": active_device,
        "model": model_size,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="XERIF-AI Local Whisper STT")
    parser.add_argument("--audio", required=True, help="Path to input audio file")
    parser.add_argument("--model", default="small", help="Whisper model size (tiny, base, small, medium)")
    parser.add_argument("--language", default="auto", help="Language code (ar, en, auto)")
    parser.add_argument("--cache_dir", default=DEFAULT_CACHE_DIR, help="Model storage directory")

    args = parser.parse_args()

    try:
        result = transcribe(args.audio, args.model, args.language, args.cache_dir)
        print(json.dumps(result, ensure_ascii=False))
    except Exception as exc:
        print(json.dumps({"success": False, "error": str(exc)}, ensure_ascii=False))
        sys.exit(1)