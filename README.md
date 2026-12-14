# Math Ants: Build a Colony on Mars

The home page is Mission K1, Counting the supply crates. It is live at https://silkwormx.github.io/math-ants/ . Jump to a run with `?run=1` through `?run=5`. Older practice levels stay at `levels.html`.

Two ants were sent to build a habitat on Mars. Every piece is earned with math.

Kepler (rust scarf, calm) and Comet (brass goggles, eager) are the same pair from [Colonies](https://github.com/Silkwormx/colonies). The pod landed. The plans did not. This time the missing manual is math. A child finishes a short round, and the habitat grows a piece: a path light, a ten-frame tank, a dome panel.

Kindergarten and 1st grade can be played. Later grades are the same kind of entry in the level list, added when those rounds exist.

Four kindergarten counting levels are teaching lessons, not only practice: K.CC.4a, K.CC.4b, K.CC.5, and K.CC.6. Each one follows SPARK. Set Up states the habitat mission. Power-Up is a three-tap warm-up. Adventure is Kepler modeling, then a guided try with Comet, then independent work with manipulatives. Reflect is how it felt plus one check. Kudos adds the habitat piece. The script for each lesson is an entry in `data/lessons.json`. Another level can use the same steps by adding an entry there. The runner is `js/teach.js`.

## Run it on this computer

Nothing to install. The site is this folder.

```bash
python3 -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080).

Open it through that address. The levels load from `data/standards.json`, and a browser will not load that file if you double-click `index.html`.

Progress stays in the browser on that device. Sound, including read-aloud, can be turned off on the play screen. Headphones help in a classroom.

## Put it on the web

Same as the original Colonies site. These are plain HTML, CSS, and JavaScript files. There is no build step.

- Keep the files at the root of the repository.
- `.nojekyll` is included so GitHub Pages serves them as-is.
- Publish the branch with Pages set to the root directory.
- Phones can add it to the home screen. `manifest.json` and `sw.js` are the same kind of setup Colonies used.

## How standards map to levels

The source list for this version is the kindergarten and 1st grade rows of `data/math-standards-K5.xlsx`. `tools/build_standards.py` writes those rows into `data/standards.json`. One object in `levels` is one level. The screens group whatever playable entries are in that array, by `grade` and `domain`. They do not have a fixed list of grades.

A playable level has a short title, a habitat piece, and an `activity` whose `engine` names a generator in `js/problems.js`. A round is four problems. Every level in the file stays open, so a child can start at the skill they need. The highlighted card is the suggested next step.

To add 2nd grade or later, append objects with the same fields: `code`, `grade`, `gradeLabel`, `domain`, `domainId`, `statement`, `title`, `piece`, `glyph`, `playable`, `rounds`, and `activity`. Set `playable` to true when the round should be clickable. Re-running the build script refreshes kindergarten and 1st grade and keeps any level whose `grade` is greater than 1.

| Grade | Standards | Playable now |
| --- | --- | --- |
| Kindergarten | 25 | yes |
| 1st | 24 | yes |

A few cells were normalized to the usual codes. The original text is kept as `sheetCode` when it differs: spacing such as `K.OA. 5`, missing dots such as `2NBT.9` and `2MD.5`, `3.MB` written for `3.MD`, a trailing dot on `4.NF.4c`, and the 5th-grade fraction rows that were labeled `5.NBT` in the fraction section (those are `5.NF`). A handful of obvious wording typos were cleaned, including `18=1-+9` to `18 = 10 + 9`.


### Kindergarten

| Code | Level | Habitat piece |
| --- | --- | --- |
|  | **Counting & Cardinality** |  |
| K.CC.1 | Count on | Path lights |
| K.CC.2 | Start here | Step stones |
| K.CC.3 | Which number? | Number stones |
| K.CC.4 | Count the rocks | Counting rope |
| K.CC.4a | Tap each one | Marker flags |
| K.CC.4b | Same how many | Twin crates |
| K.CC.4c | One more | Extra brick |
| K.CC.5 | How many? | Rock bins |
| K.CC.6 | More or less | Balance shelf |
| K.CC.7 | Which is bigger? | Number posts |
|  | **Operations & Algebraic Thinking** |  |
| K.OA.1 | Put together | Supply hatch |
| K.OA.2 | Story math | Story bench |
| K.OA.3 | Break apart | Split tank |
| K.OA.4 | Make ten | Ten-frame tank |
| K.OA.5 | Facts within 5 | Snack locker |
|  | **Number & Operations in Base Ten** |  |
| K.NBT.1 | Ten and some more | Teen shelter |
|  | **Measurement & Data** |  |
| K.MD.1 | Length or weight | Measure pegs |
| K.MD.2 | Longer or shorter | Long beam |
| K.MD.3 | Sort and count | Sort bins |
|  | **Geometry** |  |
| K.G.1 | Where is it? | Marker posts |
| K.G.2 | Name the shape | Shape windows |
| K.G.3 | Flat or solid | Flat panels |
| K.G.4 | Sides and corners | Corner braces |
| K.G.5 | Build the shape | Stick frame |
| K.G.6 | Join shapes | Dome panel |

### 1st grade

| Code | Level | Habitat piece |
| --- | --- | --- |
|  | **Operations & Algebraic Thinking** |  |
| 1.OA.1 | Picture problems | Workshop table |
| 1.OA.2 | Three groups | Triple crate |
| 1.OA.3 | Turn it around | Swap hatch |
| 1.OA.4 | What makes it | Missing brick |
| 1.OA.5 | Count on | Count-on path |
| 1.OA.6 | Make a ten | Ten bridge |
| 1.OA.7 | True or false | Equal-sign bell |
| 1.OA.8 | Find the missing | Mystery bin |
|  | **Number & Operations in Base Ten** |  |
| 1.NBT.1 | Past 100 | Hundred steps |
| 1.NBT.2 | Tens and ones | Ten-rods |
| 1.NBT.2a | A bundle of ten | Ten bundle |
| 1.NBT.2b | Teen numbers | Teen racks |
| 1.NBT.2c | Groups of ten | Ten stacks |
| 1.NBT.3 | Compare | Compare gate |
| 1.NBT.4 | Add the tens | Add-on bay |
| 1.NBT.5 | Ten more | Ten-step ladder |
| 1.NBT.6 | Take away tens | Empty racks |
|  | **Measurement & Data** |  |
| 1.MD.1 | Order by length | Three beams |
| 1.MD.2 | How many units? | Unit tiles |
| 1.MD.3 | What time? | Habitat clock |
| 1.MD.4 | Read the graph | Data board |
|  | **Geometry** |  |
| 1.G.1 | Real triangles | Shape rule |
| 1.G.2 | Make a new shape | Composite wall |
| 1.G.3 | Halves and fourths | Shared window |

## What a round is like

Pictures do the teaching: rocks to count, a ten-frame, a number line, rods and cubes, a clock, coins, shapes. The prompt is short. Hear it reads the prompt in the device voice. There is no timer.

A wrong tap says “not yet” and leaves the problem up. After a second miss, the answer is shown and the round moves on, so a child is not stuck. Finishing the four problems earns the habitat piece either way.

The big view of the habitat fills in as pieces are earned: path lights, a tank, a dome, and, after every level in the file, the glass sprout. The pod is there from the start.

## For a helper who wants to check the questions

Node is optional. Playing the app does not need it.

```bash
node tools/check-problems.mjs
```

That builds many problems for every level in the file and checks that the pictured amounts match the answer. To regenerate kindergarten and 1st grade from the spreadsheet:

```bash
python3 tools/build_standards.py
```
