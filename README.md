# NetViz Studio

> An interactive network visualization and learning platform for exploring packet flow, protocol behavior, subnetting, topology design, and hands-on networking labs.

<p align="center">
  <strong>Visualize. Configure. Simulate. Understand.</strong>
</p>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Authentication](#authentication)
- [Protocol module architecture](#protocol-module-architecture)
- [Testing](#testing)
- [Roadmap](#roadmap)
- [Educational scope](#educational-scope)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [Contact](#contact)

---

## Overview

**NetViz Studio** is a browser-based network visualization platform that makes networking concepts easier to understand through interactive simulations.

Instead of learning only from static diagrams, users can watch packets move between devices, inspect protocol fields, pause and replay events, inject failures, configure network settings, and understand why each networking decision occurs.

It is designed for:

- Networking and computer-science students
- CCNA and certification learners
- Developers learning networking fundamentals
- Instructors demonstrating protocol behavior
- IT professionals revising core networking concepts

---

## Features

### Protocol visualizers

Every visualizer is driven by a deterministic simulation engine and includes a configuration panel, animated topology, event timeline, packet/header inspector, and step-by-step explanations.

| Layer / area | Protocols |
|---|---|
| Transport | TCP, UDP, QUIC |
| Network | IPv4 (incl. fragmentation), IPv6 (incl. extension headers), ICMP, NAT/PAT |
| Data link | ARP, VLAN (802.1Q), STP |
| Routing | RIP, OSPF, IS-IS, BGP, MPLS |
| Application & security | DHCP, DNS, HTTP/HTTPS, TLS 1.2/1.3 |

Side-by-side comparison modals cover TCP vs UDP, IPv4 vs IPv6, ARP vs NDP, RIP vs OSPF, OSPF vs BGP, IS-IS vs OSPF, STP vs RSTP, VLAN vs VXLAN, NAT vs PAT, HTTP vs HTTPS, TLS 1.2 vs 1.3, ICMPv4 vs ICMPv6, and MPLS vs traditional IP.

### Simulation controls

Play, pause, restart, step forward/back, adjustable speed, packet-loss configuration, event timeline, and packet selection with field-level inspection.

### CIDR and subnetting studio

IPv4/CIDR validation, network/broadcast/usable range, subnet and wildcard masks, address classification, binary visualization, and subnet splitting.

### Topology builder

Drag-and-drop hosts, switches, routers, servers, firewalls, and clouds; configure interfaces, addressing, and routes; validate the design; send traffic and observe forwarding through ARP, MAC tables, and longest-prefix-match routing; save, import, and export topologies.

### Interactive labs

Guided and troubleshooting labs with automatic validation, fault injection, progressive hints, learning paths, saved progress, and a custom lab builder.

### Learning guides

38 concept guides (routing, switching, addressing, transport, security, cloud networking, and more) with diagrams, comparisons, common mistakes, and key takeaways.

---

## Technology stack

| Area | Technologies |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack dev), React 19, TypeScript (strict) |
| Styling & UI | Tailwind CSS v4, Lucide icons, Framer Motion, next-themes |
| Visualization | React Flow (`@xyflow/react`), SVG |
| State & validation | Zustand, Zod, `localStorage` persistence |
| Simulation | Deterministic seeded randomness (`seedrandom`) |
| Authentication | Clerk (`@clerk/nextjs`) with optional guest mode |
| Testing & quality | Vitest, React Testing Library, Playwright, ESLint |

---

## Architecture

NetViz Studio follows a modular architecture: protocol logic, simulation, topology, and lab validation are framework-agnostic TypeScript modules under `src/features/`, and UI components under `src/components/` only render their output.

```mermaid
flowchart TD
    UI[UI components] --> SIM[Simulation engine]
    UI --> TOPO[Topology store]
    UI --> LABS[Lab engine]
    UI --> CIDR[CIDR utilities]

    SIM --> REGISTRY[Protocol registry]
    REGISTRY --> MODULES[19 protocol modules]

    TOPO --> FORWARD[Forwarding engine<br/>ARP · switching · LPM]
    TOPO --> VALIDATE[Topology validator]

    LABS --> LVALIDATE[Lab validation engine]
    LABS --> FAULTS[Fault engine]
    LABS --> TOPO

    MW[Middleware] --> CLERK[Clerk auth]
```

Key principles:

- Protocol logic is separated from UI components.
- Packet animation is driven by simulation events.
- Simulations are deterministic for a given seed and configuration.
- Topology state is independent from visual rendering.
- Lab validation reads real simulation and topology state.
- New protocols are registered through a common `ProtocolModule` interface.
- Educational simplifications are documented in [`docs/networking-assumptions.md`](docs/networking-assumptions.md).

More detail: [`docs/architecture.md`](docs/architecture.md), [`docs/simulation-engine.md`](docs/simulation-engine.md).

---

## Project structure

```text
netviz-studio/
├── docs/                      # Architecture, simulation engine, module guide, assumptions
├── src/
│   ├── app/                   # Next.js App Router routes
│   │   ├── page.tsx           # Public landing page
│   │   ├── dashboard/
│   │   ├── protocols/         # Library + one route per protocol + [protocolId] (TCP/UDP)
│   │   ├── cidr/
│   │   ├── topology/
│   │   ├── labs/              # Catalog, [labId], run, custom builder, progress
│   │   ├── learn/             # Concept guides + [topicId]
│   │   ├── visualizer/
│   │   └── settings/
│   ├── components/            # UI, grouped by feature (protocols/<id>, topology, labs, landing, ui…)
│   ├── content/learn/         # Learning-guide content
│   ├── data/                  # Catalogs: protocols, labs, devices, sample topologies
│   ├── features/              # Framework-agnostic logic
│   │   ├── protocols/<id>/    # *.module, *.simulator, *.schema, *.types, *.explanations…
│   │   ├── protocols/registry.ts
│   │   ├── simulation/
│   │   ├── topology/
│   │   ├── forwarding/
│   │   ├── addressing/
│   │   ├── cidr/
│   │   └── labs/
│   ├── hooks/
│   ├── lib/
│   ├── middleware.ts          # Clerk route protection
│   └── tests/                 # Vitest unit tests + Playwright e2e
├── eslint.config.mjs
├── next.config.ts
├── playwright.config.ts
├── vitest.config.ts
└── package.json
```

---

## Getting started

### Prerequisites

- Node.js 20.9 or later
- npm 10 or later

### Setup

```bash
git clone https://github.com/apiyush-12/NetViz-Studio
cd NetViz-Studio
npm install
cp .env.example .env.local   # then add your Clerk keys (optional)
npm run dev
```

Open <http://localhost:3000>.

### Production build

```bash
npm run build
npm run start
```

---

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | No | Public base URL used for metadata and Open Graph links. Defaults to `http://localhost:3000`. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | For auth | Clerk publishable key (`pk_test_…` / `pk_live_…`). |
| `CLERK_SECRET_KEY` | For auth | Clerk secret key (server only). |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | No | Sign-in route. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | No | Sign-up route. |

Never commit `.env.local`, production credentials, tokens, or private keys.

---

## Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server (Turbopack) |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm run test` | Run unit tests (Vitest) |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run check` | Lint, typecheck, and unit-test in one step |

---

## Authentication

Authentication is provided by [Clerk](https://clerk.com).

- The landing page (`/`) is public; every other route is protected.
- `src/middleware.ts` redirects unauthenticated requests to `/` with a `redirect_url` parameter.
- `AuthGuard` (client) acts as a safety net and avoids flashing protected content.

**Guest mode:** if the Clerk keys are missing or still set to the placeholder values from `.env.example`, middleware is bypassed and protected pages display a "setup required" notice instead of crashing. This lets you explore the landing page and codebase without a Clerk account.

---

## Protocol module architecture

Each protocol is an independent module under `src/features/protocols/<id>/` implementing the shared `ProtocolModule` interface (`src/features/protocols/shared/protocol-types.ts`) and registered in `src/features/protocols/registry.ts`.

Typical module layout:

```text
src/features/protocols/arp/
├── arp.module.ts         # ProtocolModule definition (metadata, defaults, generateSimulation)
├── arp.types.ts
├── arp.schema.ts         # Zod configuration schema
├── arp.defaults.ts
├── arp.simulator.ts      # Event generation
├── arp-engine.ts         # Protocol state machine
├── arp.events.ts
├── arp.explanations.ts
├── arp.validators.ts
└── index.ts
```

### Adding a new protocol

1. Create a folder in `src/features/protocols/`.
2. Define types and a Zod configuration schema.
3. Implement the simulator (deterministic event generation).
4. Add explanations and learning objectives.
5. Register the module in `registry.ts`.
6. Add UI components under `src/components/protocols/<id>/` and a route under `src/app/protocols/<id>/`.
7. Add tests under `src/tests/protocols/<id>/`.
8. Document simplifications in `docs/networking-assumptions.md`.

See [`docs/protocol-module-guide.md`](docs/protocol-module-guide.md) for the full guide.

---

## Testing

```bash
npm run test       # unit tests: CIDR, parsers, simulators, forwarding/switching, validators
npm run test:e2e   # Playwright critical flows (starts the dev server automatically)
```

Before opening a pull request:

```bash
npm run check
npm run build
```

### Continuous integration

`.github/workflows/ci.yml` runs lint, typecheck, unit tests, and a production build on every pull request and on pushes to `main`.

---

## Roadmap

### Delivered

- [x] Authentication (Clerk) with guest-mode fallback
- [x] Protocol visualizers: TCP, UDP, QUIC, IPv4, IPv6, ICMP, NAT/PAT, ARP, VLAN, STP, RIP, OSPF, IS-IS, BGP, MPLS, DHCP, DNS, HTTP/HTTPS, TLS
- [x] CIDR calculator with binary visualization and subnet splitting
- [x] Topology builder with validation, forwarding, import/export
- [x] Guided and troubleshooting labs with automatic validation and fault injection
- [x] Learning guides

### Next

- [ ] VLSM planning and supernetting
- [ ] Simulation presets and shareable simulation links
- [ ] Server-side persistence for topologies and lab progress
- [ ] GRE, IPsec, SNMP, NTP, SSH modules
- [ ] Packet-capture import
- [ ] Collaborative / instructor-led sessions

---

## Educational scope

NetViz Studio is an educational visualization and simulation platform. It is not a replacement for physical equipment, vendor emulators, production packet-capture tools, or RFC conformance suites.

Some protocol behavior is simplified for clarity. Notable examples:

- UDP does not provide native acknowledgements or retransmission.
- ARP is used for IPv4 address resolution on a local Layer 2 network; IPv6 uses Neighbor Discovery.
- Classful addressing is a legacy concept; modern subnetting uses CIDR.
- OSPF, IS-IS, and BGP models omit advanced implementation details.
- Packet timing in the visualizer is illustrative rather than hardware-accurate.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feature/my-change`).
2. Make focused changes with tests for any networking logic.
3. Run `npm run check` and `npm run build`.
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
5. Open a pull request explaining the problem and solution; include screenshots for UI changes.

---

## Security

Please do not disclose security vulnerabilities through public issues. Report them privately to the maintainer with a description, reproduction steps, and potential impact. Never include real credentials or private user data in reports.

---

## License

No license has been selected yet. Until a `LICENSE` file is added, all rights are reserved by the author.

---

## Contact

**Project:** NetViz Studio  
**Maintainer:** Piyush Kumar  
**Repository:** <https://github.com/apiyush-12/NetViz-Studio>  
**Demo:** <https://netviz.piyussh.dev>  
**Email:** apiyushkumar2000@gmail.com

---

<p align="center">
  Built to make networking visible, interactive, and easier to understand.
</p>
