# Nadhem

**A collaborative project-management platform for student teams, built to help teams decide, not just track.**

Nadhem was developed at the Faculty of Economics and Management of Sfax (FSEGS) for the course *Information Systems Project Management* (2026–2027), under the supervision of Mrs. Imen Jdey.

**Authors:** Eya Hazemi & Emna Khlif

## The idea

A Gantt chart gives a single end date, but real task durations vary. On our sample project, the Gantt announces completion on March 2, while a simulation shows only a low probability of actually finishing by that date.

**Decision Lab**, the core feature of Nadhem, replays the project 1,000 times with random task durations (Monte Carlo simulation), estimates the probability of meeting the deadline, and lets the team compare the expected effect of a decision before changing the real plan.

## Features

**Foundation**
- Workspaces, e-mail invitations and roles (Manager, Member, Teacher)
- Kanban board with columns, cards and subtasks
- Project charter with automatic SMART criteria check (score out of 5)
- Guided methodology selection (Agile, Waterfall, V-Model, Hybrid)
- Gantt planning with dependencies, critical path and float (working days, weekends excluded)
- Project health indicator, risk register, milestones, notes
- "What if…?" simulator and teacher dashboard

**Decision Lab**
- Probability of finishing on time, with 50% / 80% / 90% completion dates and a histogram of end dates
- Task criticality (share of simulations where a task is on the critical path)
- Decision comparison using the same random draws, so the difference comes from the decision and not from chance
- Apply a decision (after confirmation) with a decision history
- Project report (A4 preview, saved as PDF from the browser)

**Nadhem Copilot**
- *Best lever*: tests shortening each task and ranks decisions by gain
- *Virtual jury*: generates questions a jury could ask, from the project data
- *Pre-mortem*: suggests failure causes that can be added to the risk register in one click
- All figures come from the simulation engine, not from an AI model. An optional Google Gemini layer exists and the application works without it.

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | Java 21, Spring Boot, Spring Data JPA (Hibernate), Spring Security with JWT, Bean Validation |
| Database | SQL Server |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, React Router, Radix UI |
| Tests | JUnit on the calculation classes |

Core calculations (planning, health, simulation, Monte Carlo, levers, methodology, SMART) are implemented as pure Java classes with no database access, so they can be unit-tested without Spring.

## Project structure

```
nadhem-backend/               Spring Boot API
nadhem-front/final front/nadhem/   React application
```

## Getting started

### Prerequisites
- Java 21
- Node.js (recent LTS version)
- SQL Server, with an empty database named `nadhem_projet` (tables are created by Hibernate on first run)

### Environment variables

Secrets are never stored in the code. Define these variables before starting the backend:

| Variable | Purpose |
|---|---|
| `DB_USERNAME` | SQL Server user |
| `DB_PASSWORD` | SQL Server password |
| `MAIL_USERNAME` | Gmail address used to send verification and invitation e-mails |
| `MAIL_PASSWORD` | Gmail app password |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `GEMINI_API_KEY` | *(optional)* enables the AI layer |
| `GEMINI_MODEL`, `GEMINI_MODEL_SECOURS` | *(optional)* main and fallback Gemini models |

### Run the backend

```bash
cd nadhem-backend
mvnw.cmd spring-boot:run        # Windows
./mvnw spring-boot:run          # macOS / Linux
```

Run the tests:

```bash
mvnw.cmd test
```

### Run the frontend

```bash
cd "nadhem-front/final front/nadhem"
npm install
npm run dev
```

Then open the address displayed by Vite in your browser. Make sure the frontend is configured to reach the backend URL (see `src/lib/env.ts`).

## Demo project used in the examples

A room booking platform (10 tasks, start on February 1, 2027, deadline March 5, 2027, team of 2). All figures quoted for Decision Lab come from this test project. Exact probabilities vary by a few points between runs because the draws are random.

## Screenshots

*Add screenshots here (Kanban, Gantt, Decision Lab histogram, decision comparison, Copilot).*

## Demo video

*Add the link to the demo video here.*

## Known limitations

- Task durations are sampled independently (no correlation between tasks).
- No per-member capacity: reassigning a task is not simulated, only its duration changes.
- Only weekends are excluded; public holidays are not taken into account yet.
- Results depend on the quality of the optimistic and pessimistic estimates.
- The simulation measures the effect of a decision, not its feasibility.
- The AI layer is optional, relies on a free external service and can be unavailable.
- Health thresholds (10% and 25% delay) are starting values to be tuned.

## Roadmap

- Tunisian public holidays calendar and member availability
- Workload distribution between team members
- Day-by-day replay of the project
- Evaluation of each member's contribution

## License

Academic project. No license specified.
