import { it, expect } from "vitest";
import { Simulation } from "../src/physics";
it("launcher drives the ball onto the physical playfield with bounded speed", () => {
  const s = new Simulation();
  s.launch(1);
  for (let i = 0; i < 240; i++) s.advance(1 / 120);
  expect(s.ball.x).toBeLessThan(440);
  expect(Math.hypot(s.ball.vx, s.ball.vy)).toBeLessThanOrEqual(1250);
});
import { circles } from "../src/physics";
it("fixed stepping produces the same trajectory for grouped frames", () => {
  const a = new Simulation(),
    b = new Simulation();
  a.launch(0.5);
  b.launch(0.5);
  for (let i = 0; i < 60; i++) a.advance(1 / 60);
  for (let i = 0; i < 120; i++) b.advance(1 / 120);
  expect(a.ball.x).toBeCloseTo(b.ball.x, 8);
  expect(a.ball.y).toBeCloseTo(b.ball.y, 8);
});
it("fast impacts do not tunnel through the side rail", () => {
  const s = new Simulation();
  s.launch(1);
  s.ball = { x: 60, y: 450, vx: -1250, vy: 0 };
  s.advance(0.1);
  expect(s.ball.x).toBeGreaterThan(49);
  expect(s.ball.vx).toBeGreaterThan(0);
});
it("moving flipper delivers an upward impulse and pause releases it", () => {
  const s = new Simulation();
  s.launch(1);
  s.ball = { x: 220, y: 715, vx: 0, vy: 100 };
  s.left = true;
  s.advance(0.05);
  expect(s.ball.vy).toBeLessThan(-400);
  s.pause(true);
  const b = { ...s.ball };
  s.advance(0.1);
  expect(s.ball).toEqual(b);
  expect(s.left).toBe(false);
  s.pause(false);
  s.advance(0.02);
  expect(s.ball.y).not.toBe(b.y);
});
it("all objective targets have an open physical approach and valid contact", () => {
  for (const c of circles.filter(
    (c) => c.kind === "buoy" || c.kind === "beacon",
  )) {
    const s = new Simulation();
    s.launch(1);
    s.ball = { x: c.x, y: c.y + 70, vx: 0, vy: -450 };
    for (let i = 0; i < 20; i++) s.advance(1 / 120);
    expect(s.rules.score).toBeGreaterThan(0);
    if (c.kind === "buoy") expect(s.rules.buoys.has(c.id)).toBe(true);
  }
});
it("resting bumper contact is scored only on contact entry", () => {
  const s = new Simulation();
  s.launch(1);
  s.ball = { x: 190, y: 235, vx: 0, vy: 0 };
  s.advance(1 / 120);
  expect(s.rules.score).toBe(150);
  for (let i = 0; i < 12; i++) s.advance(1 / 120);
  expect(s.rules.score).toBe(150);
});
it("drain inventory and restart cancel old trajectory", () => {
  const s = new Simulation();
  s.launch(1);
  s.rules.tick(6);
  s.ball = { x: 260, y: 840, vx: 0, vy: 400 };
  s.advance(0.1);
  expect(s.rules.ballNumber).toBe(2);
  expect(s.rules.phase).toBe("ready");
  s.reset();
  expect(s.ball).toEqual({ x: 470, y: 780, vx: 0, vy: 0 });
  expect(s.rules.ballNumber).toBe(1);
});
it("recovers a trapped stationary ball and caps runaway velocity", () => {
  const s = new Simulation();
  s.launch(1);
  s.ball = { x: 470, y: 790, vx: 0, vy: 10000 };
  s.advance(1 / 120);
  expect(Math.hypot(s.ball.vx, s.ball.vy)).toBeLessThanOrEqual(1250);
  const t = new Simulation();
  t.launch(1);
  for (let i = 0; i < 800; i++) {
    t.ball = { x: 258, y: 500, vx: 0, vy: 0 };
    t.advance(1 / 120);
  }
  expect(t.rules.message).toBe("Harbour current · ball freed");
});

it("rematch clears old hit effects when the game clock restarts", () => {
  const s = new Simulation();
  s.launch(1);
  s.ball = { x: 190, y: 235, vx: 0, vy: 0 };
  s.advance(0.02);
  expect(s.pulses.size).toBeGreaterThan(0);
  s.reset();
  expect(s.pulses.size).toBe(0);
  expect(s.angles).toEqual([0.48, Math.PI - 0.48]);
});

it("rejects invalid frame times and bounds simulation catch-up", () => {
  const s = new Simulation();
  s.launch(0.5);
  const initial = { ...s.ball };
  for (const elapsed of [-1, NaN, Infinity]) s.advance(elapsed);
  expect(s.ball).toEqual(initial);
  expect(s.rules.time).toBe(0);

  const capped = new Simulation();
  capped.launch(0.5);
  s.advance(3);
  capped.advance(0.1);
  expect(s.ball).toEqual(capped.ball);
  expect(s.rules.time).toBe(capped.rules.time);
});

it("defaults a non-finite launch strength and refuses to relaunch a live ball", () => {
  const s = new Simulation();
  const minimum = new Simulation();
  s.launch(NaN);
  minimum.launch(0);
  expect(s.ball).toEqual(minimum.ball);
  s.advance(0.05);
  const live = { ...s.ball };
  s.launch(1);
  expect(s.ball).toEqual(live);
});

it("nudges a live ball toward the table center but not after tilt", () => {
  for (const x of [140, 380]) {
    const s = new Simulation();
    s.launch(0);
    s.ball = { x, y: 550, vx: 0, vy: 0 };
    s.nudge();
    expect(s.ball.vx).toBe(x < 260 ? 110 : -110);
    expect(s.ball.vy).toBe(-150);
    s.rules.tick(0.4);
    s.nudge();
    s.rules.tick(0.4);
    const beforeTilt = { ...s.ball };
    s.nudge();
    expect(s.rules.tilted).toBe(true);
    expect(s.ball).toEqual(beforeTilt);
  }
});

it("a ball exactly at the bumper center receives a finite upward kick", () => {
  const sim = new Simulation();
  sim.launch(1);
  const bumper = circles[0];
  sim.ball = { x: bumper.x, y: bumper.y, vx: 0, vy: -460 / 480 };
  sim.advance(1 / 120);
  expect(sim.ball.y).toBeLessThan(bumper.y);
  expect(sim.ball.vy).toBeLessThan(0);
  expect(sim.rules.score).toBe(150);
});

it("held right flipper rises and settles after release", () => {
  const sim = new Simulation();
  const idle = sim.angles[1];
  sim.right = true;
  sim.advance(0.1);
  expect(sim.angles[1]).toBeGreaterThan(idle);
  sim.right = false;
  sim.advance(0.1);
  expect(sim.angles[1]).toBeCloseTo(idle, 8);
});
