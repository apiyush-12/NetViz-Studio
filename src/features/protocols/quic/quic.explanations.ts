import type { ExplanationSection } from "@/features/protocols/shared/protocol-types";

export const QUIC_EXPLANATION_SECTIONS: ExplanationSection[] = [
  {
    eventType: "handshake-step",
    beginner: {
      whatHappened: "QUIC started its handshake with the server.",
      whyItHappened: "A secure connection needs to be established before any data can flow. QUIC combines transport and TLS 1.3 into a single handshake.",
      protocolRule: "QUIC integrates TLS 1.3 inside CRYPTO frames, completing the handshake in just 1 round trip (1-RTT) — faster than TCP+TLS which needs 2-3 RTTs.",
      fieldsChanged: ["Connection Phase", "Encryption Level", "Packet Type"],
      whatHappensNext: "Once the handshake completes, both sides derive application encryption keys and can exchange HTTP/3 data immediately.",
      realWorldUse: "Every HTTPS connection using HTTP/3 (Google, YouTube, Cloudflare) uses QUIC's integrated handshake for faster page loads.",
    },
    advanced: {
      whatHappened: "QUIC Initial/Handshake packets exchanged carrying TLS 1.3 messages inside CRYPTO frames.",
      whyItHappened: "QUIC merges transport connection setup with TLS 1.3 key exchange, eliminating TCP's separate SYN/ACK + TLS handshake phases.",
      protocolRule: "Per RFC 9001, TLS handshake messages are carried in CRYPTO frames at the Initial and Handshake encryption levels. Key derivation uses HKDF with connection-specific salt derived from the Destination Connection ID.",
      fieldsChanged: ["CRYPTO Frame", "Encryption Level", "Packet Number Space", "Connection State"],
      whatHappensNext: "After HANDSHAKE_DONE, both endpoints derive 1-RTT application keys and discard Initial/Handshake keys. HTTP/3 streams can open immediately.",
      misconception: "QUIC doesn't 'use TLS over UDP'. TLS 1.3 is tightly integrated — QUIC manages its own retransmission of CRYPTO frames, not TCP.",
    },
  },
  {
    eventType: "packet-sent",
    beginner: {
      whatHappened: "A QUIC packet was sent carrying one or more frames.",
      whyItHappened: "Data needs to move between client and server. QUIC multiplexes multiple streams of data into a single connection.",
      protocolRule: "QUIC packets carry frames — each frame serves a specific purpose (STREAM for data, ACK for acknowledgments, etc.). Multiple frames fit in one packet.",
      fieldsChanged: ["Packet Number", "Frame Types", "Stream States"],
      whatHappensNext: "The receiver processes each frame independently. STREAM frames deliver data to the right stream, ACK frames confirm delivery.",
      realWorldUse: "Loading a web page: HTML, CSS, JS, and images all flow as independent streams in QUIC packets — if one is delayed, the others aren't blocked.",
    },
    advanced: {
      whatHappened: "QUIC Short Header (1-RTT) packet sent with multiplexed frames.",
      whyItHappened: "1-RTT packets use Short Headers (1 byte type + DCID) for minimal overhead. Frames are multiplexed for efficient wire usage.",
      protocolRule: "Per RFC 9000 §17.3, Short Header packets omit Version and SCID fields. Header protection (AES-ECB) masks packet number and first byte. Each packet can carry frames from different streams.",
      fieldsChanged: ["Packet Number", "Protected Payload", "Stream Offsets", "Flow Control Credits"],
      whatHappensNext: "Receiver decrypts payload, processes frames in order, delivers STREAM data to appropriate streams, and generates ACK frames.",
      misconception: "QUIC doesn't send one packet per stream. Multiple STREAM frames from different streams are multiplexed into single packets for efficiency.",
    },
  },
  {
    eventType: "state-change",
    beginner: {
      whatHappened: "Something important changed in the QUIC connection.",
      whyItHappened: "Events like connection migration, congestion, or stream state changes require the connection to adapt.",
      protocolRule: "QUIC supports connection migration — when a client changes networks, the connection survives because it's identified by Connection IDs, not IP addresses.",
      fieldsChanged: ["Connection State", "Path", "Congestion Window"],
      whatHappensNext: "The connection validates the new path and continues transmitting. No data is lost during the transition.",
      realWorldUse: "Walking from Wi-Fi to cellular while watching a YouTube video — QUIC keeps the stream going without buffering.",
    },
    advanced: {
      whatHappened: "Connection state transition: path migration, congestion event, or stream lifecycle change.",
      whyItHappened: "QUIC's connection-ID-based routing allows endpoints to change their 4-tuple without losing connection state. PATH_CHALLENGE/RESPONSE validates new paths.",
      protocolRule: "RFC 9000 §8.2: Path validation requires the migrating endpoint to send PATH_CHALLENGE and receive PATH_RESPONSE with matching 8-byte data. Congestion controller is reset for new paths per §9.4.",
      fieldsChanged: ["Connection ID", "Remote Address", "Congestion State", "Path Validation Status"],
      whatHappensNext: "After validation, traffic flows on the new path. Server may probe old path to distinguish migration from NAT rebinding.",
      misconception: "Connection migration isn't just 'reconnecting faster'. The TLS session, stream states, and flow control all survive — it's the same connection on a new path.",
    },
  },
];
