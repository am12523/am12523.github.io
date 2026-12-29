// Game rules with no drawing in them, so they can be tested in Node.
export const ROAD = { width: 400, height: 600, lanes: 4 };
export const CAR = { width: 46, height: 84 };
const LANE = ROAD.width / ROAD.lanes;
const PLAYER_Y = ROAD.height - CAR.height - 24;

export const laneX = lane => lane * LANE + (LANE - CAR.width) / 2;

export function newGame() {
  return { x: (ROAD.width - CAR.width) / 2, y: PLAYER_Y, others: [], distance: 0, passed: 0,
           untilNext: .6, over: false };
}

// pixels per second: starts at 260 and levels off near 620
export const speedAt = distance => 260 + 360 * (1 - Math.exp(-distance / 9000));

export const hit = (a, b, slack = 5) =>
  a.x + slack < b.x + CAR.width - slack && a.x + CAR.width - slack > b.x + slack &&
  a.y + slack < b.y + CAR.height - slack && a.y + CAR.height - slack > b.y + slack;

/** Lanes a new car may use. At least one lane must stay open near the top of the road. */
export function openLanes(others) {
  const near = others.filter(o => o.y < CAR.height * 2.4).map(o => o.lane);
  const free = [...Array(ROAD.lanes).keys()].filter(l => !near.includes(l));
  return free.length > 1 ? free : [];
}

/** Move everything forward by dt seconds. steer is -1, 0 or 1. */
export function step(g, dt, steer, random = Math.random) {
  if (g.over) return g;
  const speed = speedAt(g.distance);
  g.distance += speed * dt;
  if (steer) g.x += steer * 330 * dt;
  else {                                                  // let go and the car settles into its lane, so nobody can wait on a lane line
    const gap = laneX(Math.min(ROAD.lanes - 1, Math.floor((g.x + CAR.width / 2) / LANE))) - g.x;
    g.x += Math.sign(gap) * Math.min(Math.abs(gap), 110 * dt);
  }
  g.x = Math.max(4, Math.min(ROAD.width - CAR.width - 4, g.x));
  for (const o of g.others) o.y += speed * o.pace * dt;
  const before = g.others.length;
  g.others = g.others.filter(o => o.y < ROAD.height);
  g.passed += before - g.others.length;
  g.untilNext -= dt;
  if (g.untilNext <= 0) {
    const lanes = openLanes(g.others);
    if (lanes.length) {
      const lane = lanes[Math.floor(random() * lanes.length)];
      g.others.push({ lane, x: laneX(lane), y: -CAR.height, pace: 1, color: Math.floor(random() * 4) });
    }
    g.untilNext = (210 + 170 * random()) / speed;       // a gap in pixels, so faster means more often
  }
  g.over = g.others.some(o => hit(g, o));
  return g;
}
