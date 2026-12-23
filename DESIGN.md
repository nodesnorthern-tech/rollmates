# Rollmates

Two hamsters share one ball and climb a giant messy house together, online, from different computers. It should be frustrating in a funny way: every failure is somebody's fault.

- **Goal:** a first full climb of 20 to 30 minutes for two beginners, 12 sections, playable from a link.
- **Not a goal:** more than two players, accounts, leaderboards, phones.
- **Would be a failure:** a section that cannot be beaten, or a fall that feels like a bug.

## Rules
- Each WASD press gives the ball one shove, relative to that player's own camera.
- Five shoves in a row from one player without the other bursts the ball.
- A full jump needs both players to press space at nearly the same moment. Alone it is a tiny hop.
- Shift brakes. It only grips properly when both hold it.
- Checkpoints: falling returns you to the last corner. No mercy: you land where you fall, and a burst returns you to the last place you rested.
- Falls and bursts are blamed on somebody, and the end screen shows the totals.

## Approaches
1. **Chosen:** one browser runs the physics and the other mirrors it over a direct connection. Always in agreement and free, but the joining player feels their network delay.
2. Physics on both computers: no delay, but the balls drift apart.
3. A game server: fairest, but it costs money and needs upkeep.

## Code
- `sim.js`: physics, sections and rules. No graphics, so `node test.js` can play it.
- `game.js`: 3D view, sound, menus, networking.
- `index.html`: page and styles. `version.txt` must match `VERSION` in `game.js`.
