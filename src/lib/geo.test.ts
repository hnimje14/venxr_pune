import { describe, expect, it } from "vitest";
import {
  autoCheckoutDue,
  BEST_FIX_WINDOW_MS,
  betterFix,
  CHECKIN_EDGE_ALLOWANCE_M,
  CHECKIN_MAX_ACCURACY_M,
  fixDone,
  GOOD_FIX_M,
  distanceMetres,
  formatDistance,
  geoErrorMessage,
  osmEmbedUrl,
  outsideAllOffices,
  outsideMetres,
  parseCoordinatePair,
  parseOffice,
  parseRectangle,
} from "./geo";

describe("parseOffice", () => {
  const valid = { name: " Pune HQ ", latitude: "18.5204", longitude: "73.8567", radius_m: "150" };

  it("accepts a valid office and trims the name", () => {
    expect(parseOffice(valid)).toEqual({
      office: { name: "Pune HQ", latitude: 18.5204, longitude: 73.8567, radius_m: 150, corners: null },
      errors: [],
    });
  });

  it("rejects blank names, out-of-range coordinates and bad radii", () => {
    const { errors } = parseOffice({ name: " ", latitude: "95", longitude: "", radius_m: "10" });
    expect(errors).toHaveLength(4);
  });

  it("accepts comma decimals from some phone keyboards", () => {
    expect(parseOffice({ ...valid, latitude: "18,5204", longitude: "73,8567" }).office?.latitude).toBe(18.5204);
  });

  it("accepts the radius limits exactly and rejects fractions", () => {
    expect(parseOffice({ ...valid, radius_m: "25" }).errors).toEqual([]);
    expect(parseOffice({ ...valid, radius_m: "5000" }).errors).toEqual([]);
    expect(parseOffice({ ...valid, radius_m: "150.5" }).errors).toHaveLength(1);
  });
});

describe("distanceMetres", () => {
  it("is zero for the same point", () => {
    expect(distanceMetres({ lat: 18.52, lng: 73.85 }, { lat: 18.52, lng: 73.85 })).toBe(0);
  });

  it("matches a known distance (Pune to Mumbai ≈ 120 km)", () => {
    const d = distanceMetres({ lat: 18.5204, lng: 73.8567 }, { lat: 19.076, lng: 72.8777 });
    expect(d).toBeGreaterThan(115000);
    expect(d).toBeLessThan(125000);
  });

  it("measures ~111 m for 0.001° of latitude", () => {
    const d = distanceMetres({ lat: 18.52, lng: 73.85 }, { lat: 18.521, lng: 73.85 });
    expect(Math.round(d)).toBe(111);
  });
});

describe("formatDistance", () => {
  it("uses metres below 1 km and km above", () => {
    expect(formatDistance(87.4)).toBe("87 m");
    expect(formatDistance(1234)).toBe("1.2 km");
  });
});

describe("geoErrorMessage", () => {
  it("gives platform-specific steps when location is denied", () => {
    expect(geoErrorMessage("denied", true)).toContain("Location Services");
    expect(geoErrorMessage("denied", false)).toContain("Chrome");
    expect(geoErrorMessage("denied", false, true)).toContain("Apps → Venxr People");
    expect(geoErrorMessage("mock", false)).toContain("fake location");
  });
});

describe("parseCoordinatePair", () => {
  it("reads coordinates copied from Google Maps", () => {
    expect(parseCoordinatePair("18.5204, 73.8567")).toEqual({ lat: 18.5204, lng: 73.8567 });
    expect(parseCoordinatePair(" 18.5204 73.8567 ")).toEqual({ lat: 18.5204, lng: 73.8567 });
  });

  it("ignores anything that isn't a valid pair", () => {
    expect(parseCoordinatePair("18.5204")).toBeNull();
    expect(parseCoordinatePair("Pune office")).toBeNull();
    expect(parseCoordinatePair("95, 73")).toBeNull();
  });
});

describe("osmEmbedUrl", () => {
  it("builds an OpenStreetMap embed URL scaled around radius", () => {
    const url = osmEmbedUrl(18.5204, 73.8567, 150);
    expect(url).toContain("openstreetmap.org/export/embed.html");
    expect(url).toContain("marker=18.520400,73.856700");
    expect(osmEmbedUrl(999, 73.85)).toBeNull();
  });
});

// A 40 m (north-south) x 60 m (east-west) rectangle in Pune; 0.0001° lat ≈ 11.1 m.
const SW = "18.5200, 73.8560";
const NW = "18.520360, 73.8560";
const NE = "18.520360, 73.856568";
const SE = "18.5200, 73.856568";

describe("parseRectangle", () => {
  it("accepts four corners in any order and returns them around the rectangle", () => {
    const { corners, error } = parseRectangle([NE, SW, SE, NW]);
    expect(error).toBeUndefined();
    expect(corners).toHaveLength(4);
  });

  it("is empty when no corners are given, so the radius is used", () => {
    expect(parseRectangle(["", " ", "", ""])).toEqual({});
  });

  it("refuses some-but-not-all corners, bad pairs and shapes that aren't rectangles", () => {
    expect(parseRectangle([SW, NW, NE, ""]).error).toMatch(/all four/);
    expect(parseRectangle([SW, NW, NE, "north"]).error).toMatch(/Corner 4/);
    expect(parseRectangle([SW, NW, NE, "18.5203, 73.8580"]).error).toMatch(/rectangle/);
    expect(parseRectangle([SW, SW, NE, SE]).error).toBeDefined();
  });
});

describe("parseOffice with corners", () => {
  it("uses the rectangle and derives the centre and radius from it", () => {
    const { office, errors } = parseOffice({ name: "HQ", corner_1: SW, corner_2: NW, corner_3: NE, corner_4: SE, radius_m: "" });
    expect(errors).toEqual([]);
    expect(office?.corners).toHaveLength(4);
    expect(office?.latitude).toBeCloseTo(18.52018, 5);
    expect(office?.radius_m).toBeGreaterThanOrEqual(36);
    expect(office?.radius_m).toBeLessThanOrEqual(37);
  });
});

describe("best GPS fix for check-in", () => {
  it("keeps the most accurate reading and ignores worse ones", () => {
    let best = betterFix(null, { accuracy: 80 });
    best = betterFix(best, { accuracy: 25 });
    best = betterFix(best, { accuracy: 40 });
    expect(best.accuracy).toBe(25);
  });

  it("stops early on a good fix, otherwise at the end of the window", () => {
    expect(fixDone({ accuracy: GOOD_FIX_M }, 1_000)).toBe(true);
    expect(fixDone({ accuracy: 25 }, 5_000)).toBe(false);
    expect(fixDone({ accuracy: 25 }, BEST_FIX_WINDOW_MS)).toBe(true);
    expect(fixDone(null, BEST_FIX_WINDOW_MS)).toBe(true);
  });

  it("matches the server's check-in limits (0034)", () => {
    expect(CHECKIN_MAX_ACCURACY_M).toBe(30);
    expect(CHECKIN_EDGE_ALLOWANCE_M).toBe(20);
  });
});

describe("outsideMetres and auto check-out", () => {
  const rect = parseRectangle([SW, NW, NE, SE]).corners!;
  const office = { latitude: 18.52018, longitude: 73.856284, radius_m: 36, corners: rect };

  it("is negative inside the rectangle and roughly the distance to the edge outside", () => {
    expect(outsideMetres(office, { lat: 18.52018, lng: 73.856284 })).toBeLessThan(-15);
    const north = outsideMetres(office, { lat: 18.52036 + 0.00018, lng: 73.856284 }); // ~20 m north of the edge
    expect(north).toBeGreaterThan(18);
    expect(north).toBeLessThan(22);
  });

  it("is a circle without corners", () => {
    expect(outsideMetres({ ...office, corners: null }, { lat: 18.52018, lng: 73.856284 })).toBeCloseTo(-36, 0);
  });

  it("calls someone outside only when they're clear of the rectangle even allowing for GPS error", () => {
    const near = { lat: 18.52036 + 0.00018, lng: 73.856284 }; // ~20 m out
    expect(outsideAllOffices({ ...near, accuracy: 10 }, [office])).toBe(true);
    expect(outsideAllOffices({ ...near, accuracy: 30 }, [office])).toBe(false);
    expect(outsideAllOffices({ ...near, accuracy: 150 }, [office])).toBeNull();
  });

  it("checks out after a minute outside, not before", () => {
    expect(autoCheckoutDue(0, 59_000)).toBe(false);
    expect(autoCheckoutDue(0, 60_000)).toBe(true);
    expect(autoCheckoutDue(null, 999_999)).toBe(false);
  });
});
