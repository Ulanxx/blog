import { describe, expect, it } from "vitest";

import {
  generateInvitationCode,
  hashInvitationCode,
  invitationCodeHint,
  normalizeInvitationCode,
} from "@/modules/entitlement/invitation";

describe("invitation codes", () => {
  it("uses the Blog prefix for new invitations", () => {
    expect(generateInvitationCode()).toMatch(/^BLOG-[A-Z0-9_-]{12}$/);
  });

  it("normalizes legacy codes before hashing", () => {
    expect(normalizeInvitationCode(" muzhi-demo ")).toBe("MUZHI-DEMO");
    expect(hashInvitationCode("muzhi-demo", "secret")).toBe(
      hashInvitationCode(" MUZHI-DEMO ", "secret"),
    );
  });

  it("only exposes a short hint", () => {
    expect(invitationCodeHint("MUZHI-ABCDEFGHIJKL")).toBe(
      "MUZHI-AB…IJKL",
    );
  });
});
