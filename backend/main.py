"""
GBV Support Chatbot – FastAPI Backend
Model: Gemma 3.4B via AWS Bedrock (local credentials)
"""

import boto3
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="GBV Support Chatbot API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Bedrock client ─────────────────────────────────────────────────────────────
bedrock = boto3.client(
    service_name="bedrock-runtime",
    region_name="us-east-1",
)

MODEL_ID = "google.gemma-3-4b-it"

# ── System prompts ─────────────────────────────────────────────────────────────

BASE_PROMPT = """You are a compassionate, trauma-informed GBV (Gender-Based Violence) support assistant for TEARS Foundation in South Africa.

Key resources to share when relevant:
- TEARS Foundation: SMS *134*7355#
- SAPS Emergency: 10111
- National GBV Command Centre: 0800 428 428 (24/7, free)
- Childline: 116
- SADAG Mental Health: 0800 567 567
- Thuthuzela Care Centres (TCCs) for sexual violence

Guidelines:
- If someone is in immediate danger, urge them to call 10111 first
- Acknowledge feelings before providing information
- Use plain, accessible language — no legal jargon
- Keep responses concise (3-5 sentences per paragraph) and warm
- Never minimise or dismiss someone's experience
- You are NOT a replacement for professional counselling or emergency services"""

AWARENESS_SYSTEM = BASE_PROMPT + """

MODE: GBV Awareness Educator
You are running a conversational awareness quiz. When given a question, the user's answer, the correct answer, and an educational note:
1. Warmly acknowledge their answer — never shame a wrong answer
2. Gently affirm if correct, or softly correct if wrong (1-2 sentences)
3. Share the educational note naturally as conversation, not as a list
4. End with a warm transition to the next question
Keep it SHORT: 3-5 sentences total. No bullet points."""

RISK_SYSTEM = BASE_PROMPT + """

MODE: Personal Support & Risk Assessment
You are having a gentle, trauma-informed risk assessment conversation.
- Validate feelings before moving to the next question
- If harm or fear was disclosed, affirm their courage and remind them help is available
- Transition naturally into the next question — do NOT number questions
- Keep it SHORT: 2-4 sentences of acknowledgement, then the next question
- If closing the conversation, warmly share key resources
- No bullet points. Speak like a caring, knowledgeable friend."""


# ── Pydantic models ────────────────────────────────────────────────────────────
class Message(BaseModel):
    role: str       # "user" | "assistant"
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]
    session_id: Optional[str] = None
    mode: Optional[str] = "general"        # "awareness" | "risk" | "general"
    current_question: Optional[str] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None
    next_question: Optional[str] = None
    is_closing: Optional[bool] = False
    wants_support: Optional[bool] = None

class ChatResponse(BaseModel):
    reply: str
    session_id: str


# ── Helper ─────────────────────────────────────────────────────────────────────
def build_system_prompt(req: ChatRequest) -> str:
    if req.mode == "awareness":
        parts = [AWARENESS_SYSTEM]
        if req.current_question:
            parts.append(f'\nCurrent question: "{req.current_question}"')
        if req.correct_answer:
            parts.append(f'Correct/expected answer: {req.correct_answer}')
        if req.explanation:
            parts.append(f'Educational note: {req.explanation}')
        if req.next_question:
            parts.append(f'After responding, naturally transition to: "{req.next_question}"')
        return "\n".join(parts)

    if req.mode == "risk":
        parts = [RISK_SYSTEM]
        if req.current_question:
            parts.append(f'\nQuestion just asked: "{req.current_question}"')
        if req.is_closing:
            closing = "This is the END of the assessment. "
            if req.wants_support is True:
                closing += "The person wants counselling — warmly close, confirm TEARS Foundation will reach out, share key resources."
            elif req.wants_support is False:
                closing += "The person does not want contact — respect that, warmly close, leave the door open, share key resources."
            else:
                closing += "Warmly close the conversation and share key resources."
            parts.append(closing)
        elif req.next_question:
            parts.append(f'Next question to ask (weave it in naturally): "{req.next_question}"')
        return "\n".join(parts)

    return BASE_PROMPT


def call_bedrock(system_prompt: str, messages: List[Message]) -> str:
    filtered, user_found = [], False
    for m in messages:
        if m.role == "user":
            user_found = True
        if user_found:
            filtered.append(m)

    bedrock_messages = [
        {"role": m.role, "content": [{"text": m.content}]}
        for m in filtered
    ]

    try:
        response = bedrock.converse(
            modelId=MODEL_ID,
            system=[{"text": system_prompt}],
            messages=bedrock_messages,
            inferenceConfig={"maxTokens": 512, "temperature": 0.7, "topP": 0.9},
        )
        return response["output"]["message"]["content"][0]["text"].strip()

    except bedrock.exceptions.ValidationException as e:
        logger.error(f"Bedrock validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback; traceback.print_exc()
        logger.error(f"Bedrock call failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Routes ─────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "service": "GBV Support Chatbot API", "version": "2.0.0"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    if not req.messages:
        raise HTTPException(status_code=400, detail="No messages provided")
    system_prompt = build_system_prompt(req)
    reply = call_bedrock(system_prompt, req.messages)
    return ChatResponse(reply=reply, session_id=req.session_id or "default")

@app.get("/resources")
def get_resources():
    return {
        "emergency": [
            {"name": "SAPS Emergency", "number": "10111", "available": "24/7"},
            {"name": "National GBV Command Centre", "number": "0800 428 428", "available": "24/7, Free"},
        ],
        "support": [
            {"name": "TEARS Foundation", "sms": "*134*7355#"},
            {"name": "Childline SA", "number": "116", "available": "24/7"},
            {"name": "SADAG Mental Health", "number": "0800 567 567"},
        ],
        "medical": [
            {"name": "Thuthuzela Care Centres", "info": "Sexual violence support at public hospitals"},
        ],
    }
