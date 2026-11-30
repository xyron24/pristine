import { describe, expect, it } from "vitest";
import { SCAM_CALL_SCENARIOS } from "@/data/scamCallScenarios";
import { evaluateCallTranscript } from "@/lib/callMonitor";

describe("callMonitor - real-time incoming call safety evaluation", () => {
  it("never falsely interrupts benign family or reminder calls", () => {
    const benignTranscripts = [
      "Namaste Papa, main Rohan bol raha hoon. Aaj shaam 6 baje chai par ghar aa raha hoon.",
      "Hello sir, this is a reminder for your Apollo Clinic eye checkup tomorrow at 10 AM.",
      "Good afternoon, your MSEDCL monthly electricity bill statement has been emailed.",
      "Happy birthday Dada ji! Hum sab shaam ko video call karenge.",
    ];

    for (const transcript of benignTranscripts) {
      const result = evaluateCallTranscript(transcript);
      expect(result.status).toBe("SAFE");
      expect(result.riskScore).toBeLessThan(25);
    }
  });

  it("interrupts Scenario A (Digital Arrest / TRAI) right after the threat phrase, before Rs 50,000 transfer demand", () => {
    const scenarioA = SCAM_CALL_SCENARIOS.find((s) => s.id === "call-digital-arrest");
    expect(scenarioA).toBeDefined();

    // Intro alone should only WATCH, not prematurely cut off the caller
    const introOnlyText = (scenarioA?.segments ?? [])
      .filter((seg) => seg.atSec <= 5.5)
      .map((seg) => seg.textHinglish)
      .join(" ");
    expect(evaluateCallTranscript(introOnlyText).status).toBe("WATCHING");

    // Segments up to 12.0 seconds (after Digital Arrest warrant, before 12.8s transfer demand)
    const beforeTransferText = (scenarioA?.segments ?? [])
      .filter((seg) => seg.atSec <= 12.0)
      .map((seg) => seg.textHinglish)
      .join(" ");

    const result = evaluateCallTranscript(beforeTransferText);
    expect(result.status).toBe("INTERRUPT_NOW");
    expect(result.riskScore).toBeGreaterThanOrEqual(65);
    expect(result.spokenWarningHi).toContain("रुकिए");
  });

  it("interrupts Scenario B (Bijli Cutoff + QuickSupport) as soon as QuickSupport is requested", () => {
    const scenarioB = SCAM_CALL_SCENARIOS.find((s) => s.id === "call-bijli-cutoff");
    expect(scenarioB).toBeDefined();

    const beforeEndText = (scenarioB?.segments ?? [])
      .filter((seg) => seg.atSec <= 14.5)
      .map((seg) => seg.textHinglish)
      .join(" ");

    const result = evaluateCallTranscript(beforeEndText);
    expect(result.status).toBe("INTERRUPT_NOW");
    expect(result.matchedTriggers.some((t) => t.id === "remote-takeover-call")).toBe(
      true
    );
  });

  it("detects Devanagari Hindi live-mic scammer speech accurately", () => {
    const result = evaluateCallTranscript(
      "मैं मुंबई साइबर क्राइम से बोल रहा हूँ आपके आधार पर इलीगल पार्सल और डिजिटल अरेस्ट वारंट है"
    );
    expect(result.status).toBe("INTERRUPT_NOW");
    expect(result.riskScore).toBeGreaterThanOrEqual(65);
  });

  it("stays in WATCHING state on a single mild authority mention before threat escalates", () => {
    const result = evaluateCallTranscript(
      "Hello main Telecom Department se baat kar raha hoon."
    );
    expect(result.status).toBe("WATCHING");
  });
});
