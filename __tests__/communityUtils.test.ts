import { describe, expect, it } from "vitest";
import {
  buildReplyTree,
  buildUsernameCandidates,
  deriveBaseUsername,
  getConversationId,
  getFollowId,
  getProfileUrl,
  getSortedParticipants,
  normalizeUsername,
  parseTextWithLinks,
  safeExternalUrl,
  validateUsername,
} from "@/lib/communityUtils";
import type { CommunityReply } from "@/lib/types";

describe("communityUtils", () => {
  describe("deriveBaseUsername & normalizeUsername", () => {
    it("uses the email local-part as default username", () => {
      expect(deriveBaseUsername("xyz@gmail.com")).toBe("xyz");
      expect(deriveBaseUsername("Rohan.Verma@studio.io")).toBe("rohan.verma");
      expect(deriveBaseUsername("alice_99@example.com")).toBe("alice_99");
    });

    it("normalizes short or symbol-heavy local-parts cleanly", () => {
      expect(deriveBaseUsername("ab@gmail.com")).toBe("ab0");
      expect(deriveBaseUsername("a+tag@gmail.com")).toBe("a_tag");
      expect(deriveBaseUsername("...hello...@x.com")).toBe("hello");
      expect(deriveBaseUsername("", "uid12345678")).toBe("user_uid12345");
      expect(normalizeUsername("@UserName!")).toBe("username");
    });

    it("validates username rules", () => {
      expect(validateUsername("xyz").valid).toBe(true);
      expect(validateUsername("rohan.verma_2").valid).toBe(true);
      expect(validateUsername("ab").valid).toBe(false);
      expect(validateUsername(".badstart").valid).toBe(false);
      expect(validateUsername("badend_").valid).toBe(false);
      expect(validateUsername("has space").valid).toBe(false);
      expect(validateUsername("a".repeat(25)).valid).toBe(false);
    });

    it("builds unique candidates starting with exact base username", () => {
      const candidates = buildUsernameCandidates("xyz", "ABCDEF12345");
      expect(candidates[0]).toBe("xyz");
      expect(candidates[1]).toBe("xyz2");
      expect(new Set(candidates).size).toBe(candidates.length);
      for (const c of candidates) {
        expect(validateUsername(c).valid).toBe(true);
      }
    });
  });

  describe("deterministic IDs", () => {
    it("produces identical conversation IDs regardless of order", () => {
      expect(getConversationId("uid_b", "uid_a")).toBe("uid_a__uid_b");
      expect(getConversationId("uid_a", "uid_b")).toBe("uid_a__uid_b");
      expect(getSortedParticipants("uid_z", "uid_a")).toEqual(["uid_a", "uid_z"]);
    });

    it("produces directed follow IDs", () => {
      expect(getFollowId("alice", "bob")).toBe("alice_bob");
      expect(getFollowId("bob", "alice")).toBe("bob_alice");
    });
  });

  describe("buildReplyTree", () => {
    const mkReply = (
      id: string,
      parentReplyId: string | null,
      content: string,
      depth = 0
    ): CommunityReply => ({
      id,
      postId: "post1",
      parentReplyId,
      rootReplyId: parentReplyId,
      replyToUsername: null,
      depth,
      authorUid: "u1",
      authorUsername: "xyz",
      authorDisplayName: "XYZ",
      content,
      isDeleted: false,
      likesCount: 0,
      createdAt: "2026-12-31T00:00:00.000Z",
      updatedAt: "2026-12-31T00:00:00.000Z",
    });

    it("nests arbitrary depth replies under their parents", () => {
      const flat = [
        mkReply("r1", null, "Root 1", 0),
        mkReply("r2", null, "Root 2", 0),
        mkReply("r1a", "r1", "Child of r1", 1),
        mkReply("r1a1", "r1a", "Grandchild of r1", 2),
        mkReply("orphan", "missing_parent", "Orphan safely attached", 1),
      ];

      const tree = buildReplyTree(flat);
      expect(tree.map((n) => n.id)).toEqual(["r1", "r2", "orphan"]);
      expect(tree[0].children.map((n) => n.id)).toEqual(["r1a"]);
      expect(tree[0].children[0].children.map((n) => n.id)).toEqual(["r1a1"]);
      expect(tree[1].children).toEqual([]);
    });
  });

  describe("profile helpers", () => {
    it("builds safe profile URLs and validates external URLs", () => {
      expect(getProfileUrl("rohan.verma")).toBe("/user/rohan.verma");
      expect(safeExternalUrl("https://github.com/example")).toBe("https://github.com/example");
      expect(safeExternalUrl("example.com/project")).toBe("https://example.com/project");
      expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
      expect(safeExternalUrl("data:text/html,hi")).toBeNull();
      expect(safeExternalUrl("   ")).toBeNull();
    });
  });

  describe("parseTextWithLinks", () => {
    it("turns markdown links and bare URLs into safe clickable segments", () => {
      const segments = parseTextWithLinks(
        "Check [Demo](https://brief-ready.web.app) and https://github.com/org/repo. Also www.example.com!"
      );
      expect(segments).toEqual([
        { type: "text", value: "Check " },
        { type: "link", label: "Demo", href: "https://brief-ready.web.app/" },
        { type: "text", value: " and " },
        { type: "link", label: "https://github.com/org/repo", href: "https://github.com/org/repo" },
        { type: "text", value: ". Also " },
        { type: "link", label: "www.example.com", href: "https://www.example.com/" },
        { type: "text", value: "!" },
      ]);
    });

    it("does not turn javascript: URLs into links", () => {
      const segments = parseTextWithLinks("Nope [bad](javascript:alert(1))");
      expect(segments).toEqual([
        { type: "text", value: "Nope [bad](javascript:alert(1))" },
      ]);
    });
  });
});
