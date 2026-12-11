import { describe, expect, it } from "vitest";
import { distanceMetres, formatDistance, geoErrorMessage, osmEmbedUrl, parseCoordinatePair, parseOffice } from "./geo";

describe("parseOffice", () => {
  const valid = { name: " Pune HQ ", latitude: "18.5204", longitude: "73.8567", radius_m: "150" };

  it("accepts a valid office and trims the name", () => {
    expect(parseOffice(valid)).toEqual({
      office: { name: "Pune HQ", latitude: 18.5204, longitude: 73.8567, radius_m: 150 },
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
