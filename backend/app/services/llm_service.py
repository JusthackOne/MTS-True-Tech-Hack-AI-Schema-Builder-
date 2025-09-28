import os
import json
import httpx

MTS_GPT_API_URL = "https://api.gpt.mws.ru/v1/chat/completions"
MTS_GPT_SECRET = os.getenv("MTS_GPT_SECRET")

if not MTS_GPT_SECRET:
    raise RuntimeError("❌ MTS_GPT_SECRET is missing!")


def ask_gpt(messages: list[dict]) -> dict:
    payload = {
        "model": "qwen2.5-72b-instruct",
        "messages": messages,
        "temperature": 0.3,
        "max_tokens": 800,
        "n": 1,
        "presence_penalty": 0.0,
        "frequency_penalty": 0.0,
    }

    headers = {
        "Authorization": f"Bearer {MTS_GPT_SECRET}",
        "Content-Type": "application/json",
    }

    try:
        response = httpx.post(
            MTS_GPT_API_URL, json=payload, headers=headers, timeout=15
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]

        # 🛡️ Извлекаем JSON из текста, даже если GPT вставил фразы
        import re

        print("Ответ GPT:", content)
        match = re.search(r"({[\s\S]*})", content)
        if not match:
            raise ValueError("GPT не вернул JSON")

        raw_json = match.group(1)
        return json.loads(raw_json)

    except Exception as e:
        raise RuntimeError(f"Ошибка при запросе к GPT: {e}")
