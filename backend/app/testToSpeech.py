import openai
import os
from elevenlabs import ElevenLabs

def text_to_speech(text: str, voice_id: str, output_file: str) -> str:
    # Initialize ElevenLabs client with API key
    api_key = os.getenv("ELEVENLABS_API_KEY")  # load your ElevenLabs API key from env
    client = ElevenLabs(api_key=api_key)
    # Convert text to speech using the specified voice and model
    audio_data = client.text_to_speech.convert(
        text=text,
        voice_id=voice_id,
        model_id="eleven_multilingual_v2",       # use default or chosen TTS model
        output_format="mp3_44100_128",           # MP3 at 44.1 kHz, 128 kbps:contentReference[oaicite:2]{index=2}
    )
    # Save the binary audio data to a file (e.g., MP3 file)
    with open(output_file, "wb") as f:
        f.write(audio_data)
    return output_file  # return the file path of the saved audio


def summarize_and_speak(context_text: str, voice_id: str, audio_file: str):
    # Set up OpenAI API key
    openai.api_key = os.getenv("OPENAI_API_KEY")  # your OpenAI API key from env
    
    # 1. Generate a summary of the context using OpenAI (GPT-5 Mini model)
    response = openai.ChatCompletion.create(
        model="gpt-5-mini",
        messages=[ 
            {"role": "user", "content": f"Summarize the following text:\n{context_text}"}
        ],
        temperature=0.7  # you can adjust the creativity via temperature
    )
    summary = response["choices"][0]["message"]["content"].strip()
    
    # 2. Convert the summary text to speech using ElevenLabs TTS
    audio_path = text_to_speech(summary, voice_id, audio_file)
    
    # Return both the summary text and the path to the audio file
    return summary, audio_path
