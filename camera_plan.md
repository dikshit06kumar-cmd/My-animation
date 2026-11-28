# Camera plan

Nine-to-sixteen, 80° vertical field of view. At distance *d* the frame is
1.68·d tall and 0.93·d wide, so a 1.76 m character fills half the frame at
about 2.1 m and a 1.76 m character in a wide shot at 12 m is 8% of it.

Every camera path is three keys with beat times in `src/shots.js`; the
engine evaluates them through a monotone cubic time warp (`warpU`) with
zero speed at the first and last key, so each shot starts and ends at
rest. Beat fractions are taken from where the named thing sits in its
sentence, so the camera arrives as the word is spoken.

Every location sits in one scene, 300 m apart, in the order of the shots.

| # | Time | Location | Path (start → end) | Travel | Foreground / midground / background | In-world labels |
|---|------|----------|--------------------|--------|--------------------------------------|-----------------|
| 1 | 0:00–0:04.8 | The dike at night, 1953 | (6.0, 2.6, 6.0) → (3.2, 4.4, 10.6), push and crane up, look swinging from the crest to the street | ≈4.8 m, 1.0 m/s | drifting crate at the lens / the dike and the surge crossing it / the flooded houses and the marker post | `1 FEB 1953` on a stone post |
| 2 | 0:04.8–0:06.9 | Polder at dawn | (−4.0, 2.6, 20.0) → (−3.2, 2.4, 19.0), sideways track | ≈1.3 m, 0.6 m/s | plank walk and one villager / farmhouse, the mill on its left / the dike and the sky over it | `-2.3 m` on a stone |
| 3 | 0:06.9–0:10.4 | Drafting room | (2.4, 5.4, 5.8) → (1.0, 3.5, 4.0), push down onto the plan | ≈3.0 m, 0.9 m/s | lamp shade cropping into frame / the plan, the paper dam, the engineer behind the table / the far wall | `DELTA PLAN`, `OOSTERSCHELDE`, `9 km` on the plan; `RIJKSWATERSTAAT` nameplate |
| 4 | 0:10.4–0:14.6 | Harbour | (−4.6, 2.0, 9.0) → (−0.6, 1.85, 7.2), track from the crates to the fisherman | ≈4.4 m, 1.05 m/s | mussel crates at the lens / quay, boat, fisherman / oyster beds and the far dike | `MUSSELS` on the crates |
| 5 | 0:14.6–0:17.9 | Model hall | (2.6, 3.8, 8.6) → (0.6, 2.0, 5.4), crane down to the flume | ≈4.2 m, 1.3 m/s | hanging lamp / flume with the scale barrier, the engineer at the console / banner on its poles | `OPEN OR SHUT`, `1 : 50` on the banner |
| 6 | 0:17.9–0:22.7 | Open sea, 1980 | (−6.0, 6.5, 14.0) → (−0.5, 16.0, 6.5), crane up the portal | ≈11.7 m, 2.4 m/s | lifting ship hull / the floating pillar under the portal, two builders / the North Sea and the concrete barge | the pillar's height is read against the men, no label |
| 7 | 0:22.7–0:29.6 | The finished barrier, from the water | (−8.0, 7.5, 26.0) → (−2.0, 8.2, 16.0), track along the row and in | ≈11.7 m, 1.7 m/s | open water / the row of pillars with their doors raised, the road deck along the top / the far bays going into fog | `OOSTERSCHELDE` painted on a pillar plate |
| 8 | 0:29.6–0:34.9 | Door detail | (4.0, 6.0, 38.0) → (17.0, 4.8, 30.0), sideways track becoming a push | ≈15 m, 2.8 m/s | near pillar edge / the 25 m door and its hinge beam, a coaster threading the gap / the far row | `18 000 t` on the pillar, `42 m` on the door |
| 9 | 0:34.9–0:37.0 | Storm at the doors | (−10.0, 8.5, 30.0) → (−7.6, 7.8, 28.0), small push, low over the water | ≈3.1 m, 1.5 m/s | foam in the wash / three pillars, doors swinging down, the closing sequence / grey sea and rain | `3 m` on a board |
| 10 | 0:37.0–0:39.7 | The road on top | (7.6, 22.4, 12.0) → (6.0, 22.2, 10.6), slow push | ≈2.2 m, 0.8 m/s | parapet and a barrel / keeper's hut, the tally board, the keeper / shut doors and the sea beyond | `1986` on the hut door, 28 tallies on the board |
| 11 | 0:39.7–0:43.0 | Wide at dusk | (−26.0, 12.0, 44.0) → (−10.0, 11.0, 36.0), track around to the land | ≈18 m, 5.5 m/s | road sign at the lens / the last door coming down, the row / the village lights and the church tower | `ZIERIKZEE`, `5 km` |

## Mix

Eleven shots: four pushes or push-cranes (1, 3, 5, 6), five tracks
(2, 4, 7, 8, 11), one crane (6), two small pushes (9, 10). Net travel in
every shot; average about 10% of the frame width per second at the
subject distance; every move eased to rest at both ends.

## Cuts

Every cut is a location change, so every cut gets the 0.4 s dip to cream
(`dipAt` in `src/timing.js`), centred on the cut: 6 frames either side at
30 fps.

## Rules kept

- Nothing crosses the lens: the nearest props are 1.5–2 m from the camera
  in shots 1 and 4 and sit below the frame's centre line.
- Characters are never at the edge of frame and never behind a pole: each
  stands 1.4–2.5 m from its own camera's look-at point.
- No camera path starts inside geometry; all sit 0.8 m or more clear of
  the nearest wall or pillar.
- Every label is a painted or stencilled surface in the world, never a
  floating caption.
