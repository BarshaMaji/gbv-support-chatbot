import { useState, useRef, useEffect, useCallback } from "react";

// ── Question banks ────────────────────────────────────────────────────────────

const AWARENESS_QUESTIONS = [
  { id: "q1", section: "Understanding GBV", q: "Which of the following best describes gender-based violence (GBV)?", type: "mcq", options: ["Violence directed at a person because of their gender", "Only physical abuse between partners", "Only violence against women", "Not sure"], correct: "A — Violence directed at a person because of their gender", explanation: "GBV refers to any harmful act directed at a person based on their gender — it includes physical, emotional, sexual, financial, and online abuse." },
  { id: "q2", section: "Understanding GBV", q: "Can men, boys, and LGBTQIA+ individuals also be victims of GBV?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "GBV can affect anyone regardless of gender or identity. Anyone can be a victim or a perpetrator." },
  { id: "q3", section: "Understanding GBV", q: "GBV only refers to violence that results in physical injury — true or false?", type: "truefalse", options: ["True", "False", "Not sure"], correct: "False", explanation: "False. Emotional manipulation, financial control, sexual coercion, and online abuse are all recognised forms of GBV — physical injury is not required." },
  { id: "q4", section: "Understanding GBV", q: "Can GBV occur within a marriage or committed relationship?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes — abuse within intimate relationships is one of the most common forms of GBV and is illegal under South African law." },
  { id: "q5", section: "Recognising GBV", q: "A partner pushes someone during an argument and later apologises, saying it was accidental. Is this physical violence?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes — physical violence, even if it happened once", explanation: "Yes. Physical violence is still violence, regardless of apologies or intent. A single incident matters and is never acceptable." },
  { id: "q6", section: "Recognising GBV", q: "A partner constantly insults someone, criticises their appearance, and makes them feel worthless. Is this considered abuse?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes — emotional/psychological abuse", explanation: "Yes. This is emotional and psychological abuse. It causes real harm to a person's mental health and self-worth, and is a recognised form of GBV." },
  { id: "q7", section: "Recognising GBV", q: "Someone says 'if you leave me I will hurt you or your family.' Is this considered GBV?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes — a serious threat and form of GBV", explanation: "Yes. Threatening someone to prevent them from leaving a relationship is a serious form of GBV. Threats of harm are also a criminal offence in South Africa." },
  { id: "q8", section: "Legal Rights", q: "Is domestic violence a criminal offence under South African law?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. The Domestic Violence Act protects people from abuse by someone they have a close relationship with — partner, family member, or housemate." },
  { id: "q9", section: "Legal Rights", q: "Can a protection order legally prevent an abuser from contacting or approaching a victim?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. A protection order is granted by a court and legally prohibits an abuser from approaching, contacting, or harming you. Violating it is a criminal offence." },
  { id: "q10", section: "Legal Rights", q: "Is sexual violence within marriage recognised as a criminal offence in South Africa?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. Rape within marriage is a criminal offence under the Sexual Offences Act. Consent is required in every sexual encounter, including in marriage." },
  { id: "q11", section: "Tech-Facilitated GBV", q: "A partner demands your passwords and regularly checks your phone. Is this a form of control and possible abuse?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. Demanding access to your accounts and monitoring your digital activity without consent is a form of controlling behaviour and abuse." },
  { id: "q12", section: "Tech-Facilitated GBV", q: "Someone threatens to share your private photos unless you send money or more images. Is this a form of GBV?", type: "yesno", options: ["Yes — blackmail/sextortion", "No — a private matter", "Not sure"], correct: "Yes — blackmail/sextortion and a criminal offence", explanation: "Yes. This is sextortion — a criminal offence in South Africa. If this is happening to you, you can report it to SAPS or a support organisation." },
  { id: "q13", section: "Bystander Responsibility", q: "If you suspect someone is experiencing GBV, is offering support and helping them access services an appropriate response?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. Reaching out with compassion — without pressure — and sharing information about help available can make a real difference to someone experiencing GBV." },
  { id: "q14", section: "Social Norms", q: "Should a survivor of GBV be blamed for the abuse they experienced?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "No", explanation: "Never. The responsibility for abuse lies solely with the person who commits it. Survivors deserve compassion and support, not blame." },
  { id: "q15", section: "Social Norms", q: "Is consent something that must be ongoing and can be withdrawn at any time?", type: "yesno", options: ["Yes", "No", "Not sure"], correct: "Yes", explanation: "Yes. Consent must be freely given, ongoing, and can be withdrawn at any point — even if someone previously agreed to something." },
];

const RISK_QUESTIONS = [
  { id: "r_harmed",    q: "I want to gently check in with you. In the last 12 months, do you feel you've been harmed in any way by someone?", type: "yesno_soft", opts: ["Yes", "No", "Prefer not to say"], next_yes: "r_threats", next_no: "r_feel_safe_no" },
  { id: "r_threats",   q: "Thank you for trusting me with that. Has this person made threats toward you — verbally, physically, or online?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_threat_type", next_no: "r_physical" },
  { id: "r_threat_type", q: "What kind of threats have you experienced?", type: "multi", opts: ["Verbal", "Physical threats", "Sexual", "Online or digital", "Financial (money or housing)", "Emotional or psychological"], next: "r_fear" },
  { id: "r_physical",  q: "Has anyone physically hurt you or tried to hurt you in the last 12 months?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_weapon", next_no: "r_sexual" },
  { id: "r_weapon",    q: "I hear you, and I want to make sure you're as safe as possible. Does this person have access to a weapon like a gun or knife?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_cohabit", next_no: "r_cohabit" },
  { id: "r_cohabit",   q: "Do you live with the person who harmed you?", type: "yesno_soft", opts: ["Yes", "No", "Sometimes"], next_yes: "r_children", next_no: "r_children" },
  { id: "r_children",  q: "Are any children affected by what is happening?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_children_note", next_no: "r_sexual" },
  { id: "r_children_note", q: null, special: "children_note", next: "r_sexual" },
  { id: "r_sexual",    q: "Has anyone forced or pressured you into sexual activity when you didn't want to, or when you weren't able to consent?", type: "yesno_soft", opts: ["Yes", "No", "Prefer not to say"], next_yes: "r_sexual_authority", next_no: "r_online" },
  { id: "r_sexual_authority", q: "Has anyone used their position — like a boss, teacher, or someone with authority — to pressure you sexually?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_online", next_no: "r_online" },
  { id: "r_online",    q: "In the last 12 months, has anyone harassed, threatened, or shared your personal information online without your permission?", type: "yesno_soft", opts: ["Yes", "No"], next_yes: "r_isolation", next_no: "r_isolation" },
  { id: "r_isolation", q: "Has someone made it difficult for you to see the people who support you — friends, family, or others you trust?", type: "yesno_soft", opts: ["Yes", "No"], next_yes: "r_fear", next_no: "r_fear" },
  { id: "r_fear",      q: "Do you currently feel afraid or on edge because of someone in your life?", type: "yesno_soft", opts: ["Yes", "No"], next_yes: "r_safe_now", next_no: "r_report" },
  { id: "r_safe_now",  q: "Right now, in this moment — do you feel safe?", type: "yesno_soft", opts: ["Yes", "No", "Not sure"], next_yes: "r_report", next_no: "r_immediate_danger", next_unsure: "r_report" },
  { id: "r_immediate_danger", special: "immediate_danger" },
  { id: "r_report",    q: "Have you been able to tell anyone or report what's been happening?", type: "yesno_soft", opts: ["Yes", "No"], next_yes: "r_reported_where", next_no: "r_why_not" },
  { id: "r_reported_where", q: "That took courage. Where did you feel comfortable going for help?", type: "multi", opts: ["South African Police Service (SAPS)", "Clinic or hospital", "Counsellor or social worker", "Support organisation or NGO", "Friend or family member"], next: "r_support_pref" },
  { id: "r_why_not",   q: "I understand — there are many reasons why reporting feels difficult. Is there something specific that held you back?", type: "multi", opts: ["Wasn't sure it counted as GBV", "Felt uncomfortable talking about it", "Worried no one would believe me", "Feared the person would retaliate", "Was threatened not to report", "Unsure where or how to report"], next: "r_support_pref" },
  { id: "r_support_pref", q: "You've shared something really important today. Would you like someone to reach out to you for counselling or support?", type: "yesno_soft", opts: ["Yes, please", "No, thank you"], next_yes: "r_end_yes", next_no: "r_end_no" },
  { id: "r_feel_safe_no", q: "I'm glad you feel safe. Sometimes people around us are affected. Would you like to learn more about recognising GBV or supporting someone?", type: "yesno_soft", opts: ["Yes", "No, I'm okay"], next_yes: "r_end_learn", next_no: "r_end_ok" },
  { id: "r_end_yes",   special: "end_yes" },
  { id: "r_end_no",    special: "end_no" },
  { id: "r_end_learn", special: "end_learn" },
  { id: "r_end_ok",    special: "end_ok" },
];

const API_BASE = "http://localhost:8000";

// ── Component ─────────────────────────────────────────────────────────────────
export default function App() {
  const [mode, setModeState] = useState("awareness");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [awarenessIdx, setAwarenessIdx] = useState(0);
  const [currentRiskId, setCurrentRiskId] = useState(null);
  const [riskAnswers, setRiskAnswers] = useState({});
  const [conversationHistory, setConversationHistory] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const addBotMsg = useCallback((text, quickBtns = []) => {
    setMessages(prev => [...prev, { role: "bot", text, quickBtns }]);
  }, []);

  const addUserMsg = useCallback((text) => {
    setMessages(prev => [...prev, { role: "user", text }]);
  }, []);

  // ── API call ────────────────────────────────────────────────────────────────
  const callBackend = useCallback(async (userText, payload = {}) => {
    const userMsg = { role: "user", content: userText };
    const newHistory = [...conversationHistory, userMsg];
    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newHistory, ...payload }),
      });
      const data = await res.json();
      const reply = data.reply || "Thank you for sharing that with me.";
      setConversationHistory([...newHistory, { role: "assistant", content: reply }]);
      return reply;
    } catch {
      return null;
    }
  }, [conversationHistory]);

  // ── Mode switch ─────────────────────────────────────────────────────────────
  const switchMode = useCallback((m) => {
    setModeState(m);
    setMessages([]);
    setConversationHistory([]);
    setHasStarted(false);
    setAwarenessIdx(0);
    setCurrentRiskId(null);
    setRiskAnswers({});
    if (m === "awareness") bootAwareness();
    else bootRisk();
  }, []); // eslint-disable-line

  const bootAwareness = () => {
    setTimeout(() => {
      setMessages([{
        role: "bot",
        text: "Hello, and welcome. 💚 I'm here as a safe, confidential space to explore what gender-based violence is, your rights, and how to get support.\n\nWe'll go through some questions together — feel free to answer in your own words or use the options I suggest. There are no wrong answers here. Ready to begin?",
        quickBtns: ["Yes, let's start", "Tell me more first"],
      }]);
    }, 300);
  };

  const bootRisk = () => {
    setTimeout(() => {
      setMessages([{
        role: "bot",
        text: "Hello. I'm really glad you're here. This is a safe, private space — everything you share stays between us.\n\nI'd like to gently check in with you about some things that may have happened. You can answer as much or as little as you're comfortable with, and you can stop at any time.\n\nAre you okay to continue?",
        quickBtns: ["Yes, I'm ready", "I have a question first"],
      }]);
    }, 300);
  };

  // ── Awareness flow ──────────────────────────────────────────────────────────
  const askNextAwareness = useCallback(async (idx) => {
    if (idx >= AWARENESS_QUESTIONS.length) {
      addBotMsg(
        "You've completed all the awareness questions — that's wonderful! 🌟\n\nYou now have a strong understanding of GBV, your rights, and how to support others.\n\nIf you ever need real support:\n• TEARS Foundation: SMS *134*7355#\n• National GBV Helpline: 0800 428 428 (free, 24/7)\n• SAPS Emergency: 10111\n\nWould you like to switch to the personal support check-in?",
        ["Yes, switch to personal support", "No, thank you"]
      );
      return;
    }
    const q = AWARENESS_QUESTIONS[idx];
    const sectionTag = `[${q.section} · Question ${idx + 1} of ${AWARENESS_QUESTIONS.length}]\n\n`;
    let btns = q.options || [];
    addBotMsg(sectionTag + q.q, btns);
    setAwarenessIdx(idx + 1);
  }, [addBotMsg]);

  const handleAwarenessAnswer = useCallback(async (userText, idx) => {
    setLoading(true);
    const q = AWARENESS_QUESTIONS[idx - 1];
    const nextQ = AWARENESS_QUESTIONS[idx];

    const reply = await callBackend(userText, {
      mode: "awareness",
      current_question: q.q,
      correct_answer: q.correct,
      explanation: q.explanation,
      next_question: nextQ?.q || null,
    });

    if (reply) {
      const btns = nextQ ? ["Next question →"] : [];
      addBotMsg(reply, btns);
    } else {
      // fallback
      addBotMsg(
        `Thank you for your answer! ${q.explanation}`,
        nextQ ? ["Next question →"] : []
      );
    }
    setLoading(false);
  }, [callBackend, addBotMsg]);

  // ── Risk flow ───────────────────────────────────────────────────────────────
  const getRiskQ = (id) => RISK_QUESTIONS.find(q => q.id === id);

  const handleSpecial = useCallback(async (special, rId, userText) => {
    if (special === "immediate_danger") {
      addBotMsg(
        "Your safety is the most important thing right now. 💚\n\nPlease call 10111 (SAPS Emergency) immediately if you are in danger.\n\nYou can also call the National GBV Command Centre: 0800 428 428 — available 24/7 and the call is free.\n\nI'm still here with you. Is there anything you'd like to talk through?"
      );
      setCurrentRiskId(null);
      return;
    }
    if (special === "children_note") {
      addBotMsg("Thank you for letting me know. Children's safety matters deeply — we can include child-specific support resources for you.");
      const nextId = getRiskQ(rId)?.next;
      if (nextId) setTimeout(() => { setCurrentRiskId(nextId); askRiskQuestion(nextId); }, 1200);
      return;
    }
    const closingMap = {
      end_yes: { wants_support: true },
      end_no: { wants_support: false },
      end_learn: { wants_support: null },
      end_ok: { wants_support: null },
    };
    setLoading(true);
    const extra = closingMap[special] || {};
    const reply = await callBackend(userText, {
      mode: "risk",
      current_question: getRiskQ(rId)?.q || "",
      is_closing: true,
      ...extra,
    });
    addBotMsg(reply || "Thank you for speaking with me today. Remember, support is always available — TEARS Foundation: SMS *134*7355# | National GBV Helpline: 0800 428 428 (free, 24/7) | SAPS: 10111");
    setCurrentRiskId(null);
    setLoading(false);
  }, [addBotMsg, callBackend]); // eslint-disable-line

  const askRiskQuestion = useCallback((id) => {
    const q = getRiskQ(id);
    if (!q) return;
    if (q.special) { handleSpecial(q.special, id, ""); return; }
    addBotMsg(q.q, q.opts || []);
  }, [addBotMsg, handleSpecial]);

  const handleRiskAnswer = useCallback(async (userText, rId) => {
    setLoading(true);
    const q = getRiskQ(rId);
    if (!q) { setLoading(false); return; }

    setRiskAnswers(prev => ({ ...prev, [rId]: userText }));

    const lower = userText.toLowerCase();
    const isYes = /\byes\b|yeah|yep|correct|true|i have|i've|happened|it did/.test(lower);
    const isNo = /\bno\b|never|haven't|not that|nope/.test(lower);

    if (q.special) { handleSpecial(q.special, rId, userText); setLoading(false); return; }

    let nextId = null;
    if (q.type === "yesno_soft") {
      if (isNo && q.next_no) nextId = q.next_no;
      else if (isYes && q.next_yes) nextId = q.next_yes;
      else if (lower.includes("not sure") || lower.includes("unsure") || lower.includes("prefer not")) {
        nextId = q.next_unsure || q.next_no || q.next_yes;
      } else {
        nextId = q.next_yes || q.next_no;
      }
    } else if (q.type === "multi") {
      nextId = q.next;
    }

    const nextQ = nextId ? getRiskQ(nextId) : null;

    // closing specials
    if (nextQ?.special && ["end_yes", "end_no", "end_learn", "end_ok"].includes(nextQ.special)) {
      setCurrentRiskId(nextId);
      const reply = await callBackend(userText, {
        mode: "risk",
        current_question: q.q,
        is_closing: true,
        wants_support: nextQ.special === "end_yes" ? true : nextQ.special === "end_no" ? false : null,
      });
      addBotMsg(reply || "Thank you for speaking with me today. Support is always available — TEARS Foundation: SMS *134*7355# | GBV Helpline: 0800 428 428 | SAPS: 10111");
      setCurrentRiskId(null);
      setLoading(false);
      return;
    }

    if (nextQ?.special === "immediate_danger") {
      setCurrentRiskId(nextId);
      const reply = await callBackend(userText, { mode: "risk", current_question: q.q });
      addBotMsg(reply || "Thank you for sharing that.");
      setTimeout(() => { handleSpecial("immediate_danger", nextId, ""); }, 800);
      setLoading(false);
      return;
    }

    const reply = await callBackend(userText, {
      mode: "risk",
      current_question: q.q,
      next_question: nextQ?.q || null,
      is_closing: false,
    });

    let btns = [];
    if (nextQ?.type === "yesno_soft") btns = nextQ.opts || [];
    else if (nextQ?.type === "multi" && nextQ.opts) btns = nextQ.opts.slice(0, 5);

    if (reply) {
      addBotMsg(reply, btns);
    } else if (nextQ?.q) {
      addBotMsg(nextQ.q, btns);
    } else {
      addBotMsg("Thank you for sharing that with me.");
    }

    setCurrentRiskId(nextId);
    setLoading(false);
  }, [callBackend, addBotMsg, handleSpecial]);

  // ── Send ────────────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;
    setInput("");
    addUserMsg(userText);

    if (userText.toLowerCase().includes("switch to personal support")) {
      switchMode("risk");
      return;
    }

    if (mode === "awareness") {
      if (!hasStarted) {
        setHasStarted(true);
        await askNextAwareness(0);
        return;
      }
      if (/next question|ready|continue/i.test(userText)) {
        await askNextAwareness(awarenessIdx);
        return;
      }
      await handleAwarenessAnswer(userText, awarenessIdx);
    } else {
      if (!hasStarted) {
        setHasStarted(true);
        setCurrentRiskId("r_harmed");
        askRiskQuestion("r_harmed");
        return;
      }
      if (currentRiskId) {
        await handleRiskAnswer(userText, currentRiskId);
      } else {
        addBotMsg("I'm still here if you need anything. You can call the National GBV Helpline at 0800 428 428 (free, 24/7) anytime. 💚");
      }
    }
  }, [input, loading, mode, hasStarted, awarenessIdx, currentRiskId, addUserMsg, askNextAwareness, handleAwarenessAnswer, askRiskQuestion, handleRiskAnswer, switchMode, addBotMsg]);

  useEffect(() => { bootAwareness(); }, []); // eslint-disable-line

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="app-root">
      <div className="crisis-bar">
        <span>🚨 Immediate danger? Call <strong>10111</strong> &nbsp;|&nbsp; National GBV Helpline: <strong>0800 428 428</strong> (free, 24/7)</span>
      </div>

      <div className="chat-header">
        <div className="header-avatar">💚</div>
        <div className="header-info">
          <strong>TEARS Foundation Support</strong>
          <span>Confidential &amp; compassionate</span>
        </div>
        <span className="safe-badge">✓ Safe space</span>
      </div>

      <div className="mode-toggle">
        <button className={`mode-btn${mode === "awareness" ? " active" : ""}`} onClick={() => switchMode("awareness")}>
          GBV Awareness
        </button>
        <button className={`mode-btn${mode === "risk" ? " active" : ""}`} onClick={() => switchMode("risk")}>
          Personal Support
        </button>
      </div>

      <div className="messages">
        {messages.map((msg, i) => (
          <div key={i} className={`msg-row ${msg.role}`}>
            {msg.role === "bot" && <div className="bot-avatar">💚</div>}
            <div className={`bubble ${msg.role}`}>
              {msg.text.split("\n").map((line, j) => (
                <span key={j}>{line}{j < msg.text.split("\n").length - 1 && <br />}</span>
              ))}
              {msg.quickBtns?.length > 0 && (
                <div className="quick-btns">
                  {msg.quickBtns.map((btn, j) => (
                    <button key={j} className="qb" onClick={() => sendMessage(btn)}>{btn}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="msg-row bot">
            <div className="bot-avatar">💚</div>
            <div className="bubble bot typing">
              <span className="dot" /><span className="dot" /><span className="dot" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <textarea
          ref={inputRef}
          className="user-input"
          value={input}
          onChange={e => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px"; }}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          placeholder="Type here or choose an option above…"
          rows={1}
          disabled={loading}
        />
        <button className="send-btn" onClick={() => sendMessage()} disabled={loading || !input.trim()} aria-label="Send">
          ➤
        </button>
      </div>
    </div>
  );
}
