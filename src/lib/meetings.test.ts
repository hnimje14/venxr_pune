import { describe, expect, it } from "vitest";
import { meetingDay, meetingWhen, oneOnOnePartners, parseMeeting, parseMeetingLink } from "./meetings";

const now = new Date("2026-12-11T04:30:00Z"); // 10:00 IST

describe("parseMeeting", () => {
  it("reads the date and time as IST", () => {
    expect(parseMeeting({ date: "2026-12-14", time: "10:30", minutes: "30", agenda: "  Goals  " }, now)).toEqual({
      ok: true,
      startsAt: "2026-12-14T10:30:00+05:30",
      minutes: 30,
      agenda: "Goals",
      link: null,
    });
  });
  it("refuses past times, far-off dates and odd lengths", () => {
    expect(parseMeeting({ date: "2026-12-11", time: "09:59", minutes: "30", agenda: "" }, now).ok).toBe(false);
    expect(parseMeeting({ date: "2027-04-01", time: "10:00", minutes: "30", agenda: "" }, now).ok).toBe(false);
    expect(parseMeeting({ date: "2026-12-14", time: "10:00", minutes: "10", agenda: "" }, now).ok).toBe(false);
    expect(parseMeeting({ date: "", time: "10:00", minutes: "30", agenda: "" }, now).ok).toBe(false);
  });
  it("keeps a Teams link and refuses anything that isn't a full https URL", () => {
    const teams = "https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc";
    expect(parseMeeting({ date: "2026-12-14", time: "10:30", minutes: "30", agenda: "", link: ` ${teams} ` }, now)).toMatchObject({ ok: true, link: teams });
    expect(parseMeeting({ date: "2026-12-14", time: "10:30", minutes: "30", agenda: "", link: "teams meeting" }, now).ok).toBe(false);
  });
});

describe("parseMeetingLink", () => {
  it("treats blank as no link", () => {
    expect(parseMeetingLink("  ")).toEqual({ ok: true, link: null });
  });
  it("refuses http, spaces and very long links", () => {
    expect(parseMeetingLink("http://teams.microsoft.com/x").ok).toBe(false);
    expect(parseMeetingLink("https://teams.microsoft.com/a b").ok).toBe(false);
    expect(parseMeetingLink(`https://x.com/${"a".repeat(500)}`).ok).toBe(false);
  });
});

describe("meetingWhen / meetingDay", () => {
  it("shows the IST day and times", () => {
    expect(meetingWhen("2026-12-14T10:30:00+05:30", 30)).toMatch(/Mon,? 14 Dec, 10:30\s?am – 11:00\s?am/i);
    expect(meetingDay("2026-12-14T23:30:00+05:30")).toBe("2026-12-14");
    expect(meetingDay("2026-12-14T19:00:00Z")).toBe("2026-12-15");
  });
});

describe("oneOnOnePartners", () => {
  it("is my manager and my direct reports, nobody else", () => {
    const people = [
      { id: "boss", manager_id: null },
      { id: "me", manager_id: "boss" },
      { id: "a", manager_id: "me" },
      { id: "b", manager_id: "a" },
      { id: "peer", manager_id: "boss" },
    ];
    const r = oneOnOnePartners("me", "boss", people);
    expect(r.manager?.id).toBe("boss");
    expect(r.reports.map((p) => p.id)).toEqual(["a"]);
  });
});
