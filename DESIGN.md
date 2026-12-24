# Rollmates

Two hamsters, chained together, climb a giant messy house together, online, from different computers. It should be frustrating in a funny way: every failure is somebody's fault.

- **Goal:** a first full climb of 20 to 30 minutes for two beginners, 12 sections, playable from a link.
- **Not a goal:** more than two players, accounts, leaderboards, phones.
- **Would be a failure:** a section that cannot be beaten, or a fall that feels like a bug.

## Rules (version 2, after the shared ball turned out not to be fun)
- Each player has a ball. A physical chain joins them: it collides with the scenery, snags, and drags.
- WASD rolls, Space jumps, Shift grips the ground.
- A hanging player holds Space to climb the chain, which only works while the partner is on solid ground.
- The toaster and the cushions need both players.
- Kind saves at every cushion, Difficult at every third, No mercy never.
- Falls are blamed on whoever left the ground first; rescues are counted too.
- The joining player's own ball is predicted locally and corrected by the host, so it answers at once.

## Approaches
1. **Chosen:** one browser runs the physics and the other mirrors it over a direct connection. Always in agreement and free.
2. Physics on both computers: no delay, but the balls drift apart.
3. A game server: fairest, but it costs money and needs upkeep.

## Code
- `sim.js`: physics, sections and rules. No graphics, so `node test.js` can play it.
- `game.js`: 3D view, sound, menus, networking.
- `index.html`: page and styles. `version.txt` must match `VERSION` in `game.js`.

## Finding each other online (2.1)
`net.js` replaces PeerJS, whose shared free server rate-limited us (HTTP 429, about an hour). Host and guest swap one hello through several public MQTT relays at once, and any one is enough. The hello is encrypted with a key made from the room code. After that the browsers talk directly over WebRTC. Dropped relays are retried with growing pauses. If no direct connection opens within 8 seconds (the free TURN server we used no longer exists), the game travels through a relay instead, encrypted, at 15 updates a second. Relays are pinged so a silently dead connection is replaced, and a host keeps the same room code between visits.

## Version 3
- Two games, picked in the room. **Chained** is `sim.js`; **One wheel each** is `wheels.js`, which exposes the same functions so the page, camera and online play are shared.
- One wheel each follows Hamsteria's rule: no jump and no steering, each player only rolls their own wheel forward or back, or brakes. Wheels are flat discs with a round tyre, so they touch exactly where they are drawn.
- Its map has 12 sections, each with a different idea: rails, pivots, uneven belts, butter, seesaws, hammers, lifts, a pair of buttons, turntables, sweepers, crumbling biscuits, a jump.
- Chain links no longer hold a ball back by catching on scenery; only the full stretched length does. That was the hidden blocker on the first ruler.
- Climbing is one steered path: out from under the ledge, up, and down onto free ground beside the partner.
- Tests: `node test.js` and `node test-wheels.js`, both with bots that must finish every section.

## Version 4 (branch `next`, not published until asked)
- Each game has two maps: Messy house and Toy workshop (`maps2.js`). The host picks game, map and difficulty.
- Reusable moving pieces live in `parts` in `sim.js`: belts, seesaws, balances, scales, plates, doors, hammers, lifts, blinking tiles, logs, pistons, springs, warm air.
- Rising water: saves every third cushion, but water climbs from below the last save. Touching it costs a fall.
- `fx.js` holds the look: toon light, glow, a mood per map (sunset, night) and light simulations for cloth flags, rope lights, dust, water and warm air. None of it touches the physics.
- Graphics is Auto by default: it lowers glow resolution first, then drops glow, then the simulations.
- Tests: `node test-maps2.js` for the second Chained map, `MAP=1 node test-wheels.js` for the second wheel map.

## Version 4.1
- Wheels: gentle build-up (`ACC` 3, was 15), softer brakes (`BRAKE` 11), and `EVEN`: when both push the same way the axle evens out the speeds, so a late start is a nudge. Moving obstacles were slowed to match.
- `C` starts a shared 3-2-1-GO, and the two boxes at the bottom right show what each player is pressing.
- Butter: less push (4.2) and almost no hold (.25). A partner on butter cannot anchor a hanging player.
- Chain: 12 links that lie over edges. A ball only feels the chain when the way along it uses up the full length, and it tightens over the last 7%. The links never tug on a ball by snagging.

## Version 4.2
- **Sky garden** (`maps3.js`), a third map for One wheel each: open sky, 12 sections. Hamsteria was the reference for the kind of obstacle (winding ridges, pipes, twin rails, tubes, swings, spirals, a downhill jump); the layouts, art and names are our own.
- New building pieces in `sim.js`: `curve`, `beside`, `track`, `pipe`, `trough`, `swing`, `ferris`. Curved roads are short straight pieces for the physics and one smooth shape on screen (`sweep` in `game.js`), made from the same points.
- Downhill the cart now rolls faster than its driving speed, also while holding forward. Brake early.
- Rising water is one life: no saves, falls are survivable, touching the water sends both players to the very bottom.
- Test: `MAP=2 node test-wheels.js`.

## Version 5
- **Bigger balls** (radius 1, was .8) and a longer chain (6.6, was 5.8). Every map was respaced for them.
- **Hanging on both sides:** the chain keeps a guide string that remembers which side of things it went past, so it bends over an edge and holds both hamsters. The two sides balance like a pulley, and one of you climbs over by holding jump. The swinging dies down when nobody pushes.
- **Climbing** aims for a level spot beside the partner first, and only then for a higher or lower one (slopes).
- **Hamsters run on their own:** the legs follow the keys, not the ball. From a standstill they scramble while the ball barely moves.
- **Chained is harder:** narrower paths, a faster fan, and a third map, "Loose ends" (`maps4.js`), over open sky.
- **Two pilots** (`plane.js`): one seat pitches, the other turns, either one can slow down, nobody can stop. Rings have to be flown through in order. C swaps seats. Two maps of 12 sections. Rising water: a crash costs the section, touching the water costs the run.
- **Camera:** the floating dust used to count as a wall and pulled the camera in at random. Fixed for all games.
- **Tests:** `node test-plane.js [section|rules]`, with `MAP=0|1`.
