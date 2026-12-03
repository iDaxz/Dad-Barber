# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + Tailwind CSS (frontend), Spring Boot / Java (backend API), Supabase as hosted PostgreSQL. Chosen by the user. Deploy target planned: Vercel (frontend) and Render or Railway (backend).

## Users

- **Clients of the barbershop**: men and kids from Barranco, Chorrillos and Miraflores (Lima, Peru) who want a haircut at a fixed time instead of queuing at peak hours. Mostly on a phone, often deciding in the moment.
- **Barbershop staff / admin**: the owner and barbers who run the day's agenda, confirm arrivals, manage barbers, services and products, and receive new bookings in real time.
- **Portfolio reviewers**: the project is a fictional demo for the author's portfolio; recruiters and clients judge craft, UX and engineering.

## Product Purpose

Dad Barber is a fictional barbershop website with in-site appointment booking and a product catalog. The problem: busy barbershops have queues at peak hours and no turn tracking, so clients leave for other shops. Success means a client picks service, barber, date and time, gets a booking code on the spot, and the shop sees every booking in its admin panel.

## Positioning

Booking lives inside the site with live availability per barber (most barbershop sites send people to Fresha or Squire). The home page shows today's free slots per barber before anything else.

## Operating Context

- Booking flow: service → barber (or "el primero libre") → date and time → client data → ticket with code `DB-XXXXX`.
- A chosen slot is held for 5 minutes; the database rejects overlapping bookings for one barber; slots update live for everyone.
- Notifications: admin panel in real time, plus a prefilled WhatsApp (`wa.me`) message. Meta WhatsApp Cloud API is a possible later phase.
- Products: no cart. The client picks a quantity and is sent to WhatsApp with a prefilled order; payment and pickup are arranged there.
- Payment for services happens at the shop (cash, card, Yape, Plin). The site never charges.

## Capabilities and Constraints

- Pages: Inicio, Servicios, Productos (+ product detail), Barberos, Reservar, Admin panel. "Mi cita" was dropped on 2026-11-10 at the user's request and replaced by Barberos; clients cancel or change a booking by WhatsApp with their code, and staff do it in the panel.
- Currency: soles (S/). Spanish (Peru) only.
- Phone number is an example, stored in configuration, never printed on the page.
- Address: district only (Barranco, Lima), no street or number.
- All business content (barbers, services, prices, hours, products) is defined in `docs/etapa-0/hoja-de-datos.md` and approved.

## Brand Commitments

- Name: **Dad Barber** (changed 2026-11-10 from "Dad-Baber" at the user's request when the hero was rebuilt).
- Story: every great barber had a master. Ernesto Quispe, the master and founder, trained the other three barbers. Brand line, used once: **"El oficio se aprende. El legado se construye."**
- Voice: second person, concrete sensory facts, no "experiencia", "elevar", "pasión", no exclamation marks.
- The user wants a **wood colour to dominate** the palette, with contrasting colours around it.
- **Standing visual preference (2026-11-10):** the user chose the barbershop category standard (dark interior photography, serif display, metallic accent) over invented worlds, with **wood (walnut and oak) replacing gold** as the accent and surface. Quality bar: CRISP Barbershop (crispmtl.com) and the Dribbble shot "Where Precision Meets".
- Design must not look generic or templated; each page and section should have its own composition. No repeated "big image right, big text left" layout.
- Photographs: licensed stock (Unsplash / Pexels), credited in one footer line.
- A logo/icon is still to be designed.

## Evidence on Hand

None real: it is a fictional business. No reviews, ratings, client counts or awards may be shown; none exist.

## Product Principles

1. The first screen answers "can I get a chair today, and with whom?".
2. Booking never double-books: correctness over cleverness, validated on the server.
3. Plain, concrete language; every price and duration is the real one used by the agenda.
4. Mobile first for clients; dense and fast for the admin.

## Accessibility & Inclusion

WCAG 2.2 AA target: keyboard-complete booking flow, visible focus, 44px touch targets, reduced-motion respected.
