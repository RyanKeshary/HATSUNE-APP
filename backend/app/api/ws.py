import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.ml.feature_extraction import extract_features
from app.ml.signal_generator import SyntheticSignalSource

router = APIRouter(tags=["WebSocket Streaming"])
_synthetic_source = SyntheticSignalSource()


@router.websocket("/ws/signal")
async def signal_stream_ws(websocket: WebSocket):
    """
    WebSocket endpoint for simulated sEMG signal streaming.
    Explicitly marks all streamed packets as simulated unless real hardware is connected.
    """
    await websocket.accept()
    target_word = "HELLO"
    try:
        while True:
            try:
                raw_msg = await asyncio.wait_for(websocket.receive_text(), timeout=0.05)
                cmd = json.loads(raw_msg)
                if isinstance(cmd, dict) and cmd.get("word"):
                    target_word = str(cmd["word"]).upper()
            except (asyncio.TimeoutError, json.JSONDecodeError):
                pass

            packet = _synthetic_source.acquire(
                duration_sec=0.5,
                word=target_word,
                sample_rate=500,
                amplitude=1.0,
                noise_level=0.08,
            )
            feats = extract_features(packet.samples, packet.channel_names)
            await websocket.send_json(
                {
                    "source_type": packet.source_type,
                    "is_simulated": True,
                    "timestamp": packet.timestamp,
                    "channel_names": packet.channel_names,
                    "samples": packet.samples,
                    "rms": feats["summary"]["rms"],
                    "mav": feats["summary"]["mav"],
                    "quality": feats["quality"],
                }
            )
            await asyncio.sleep(0.5)
    except WebSocketDisconnect:
        return
