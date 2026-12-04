# Handmarks

Hand-drawn teacher markings for step-by-step math solutions on the web.

Handmarks plays a worked solution one step at a time and marks it up the way a teacher would with a pen: loops around terms, cross-outs, "cross out and write the new number," underlines, handwritten notes, and curved arrows. It also sketches rise/run, distance and midpoint on a coordinate grid. Marks have a slight hand-drawn wobble that looks the same every time a step replays.

It works for any math content you write: you supply the steps as TeX, and Handmarks draws on top of them. It has no dependencies other than [KaTeX](https://katex.org) for the math.

**[Live demo](https://gordondhaley2024-tttt.github.io/handmarks/)**: try every mark in your browser, or open `index.html` locally.

## Quick start

```html
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
<link rel="stylesheet" href="handmarks.css">
<script src="handmarks.js"></script>

<div id="solution"></div>
<script>
  Handmarks.player(document.getElementById('solution'), {
    steps: [
      { tex: '2x \\htmlClass{t-b}{+\\,6} = 14', note: 'Undo the +6 first.',
        fx: [{ kind: 'circle', target: 't-b', color: '#2F80ED' }] },
      { tex: '\\htmlClass{t-x}{x = 4}', fx: [{ kind: 'box', target: 't-x', color: '#27AE60' }] }
    ]
  }).play();
</script>
```

## Marking terms

Tag any part of the TeX with `\htmlClass{t-name}{...}`, then refer to it by `t-name` in a mark. Handmarks tells KaTeX to trust only `\htmlClass`.

## Script format

```js
{
  figure: Handmarks.grid({...}),   // optional SVG shown above the steps
  steps: [
    { tex: '...',                  // KaTeX source for this line
      note: '...',                 // optional plain-text explanation under the line
      fx:  [ ...marks ],           // optional marks drawn on this line, in order
      fig: 'riserun:1:2:4:8' }     // optional mark drawn on the figure
  ]
}
```

### Marks on a line (`fx`)

| kind | fields | what it draws |
|---|---|---|
| `circle` / `box` | `target`, `color` | a loop around the term |
| `strike` | `target`, `color` | a pen stroke through the term, which turns gray |
| `cancelto` | `target`, `to`, `color` | strike, then write `to` above it |
| `underline` | `target`, `color` | a slightly curved line under the term |
| `note` | `target`, `text`, `side` (`above`/`below`), `color` | handwritten text by the term |
| `arrow` | `from`, `to`, `side` (`above`/`below`), `color` | a curved arrow between two terms |
| `color` | `target`, `color` | recolors the term |

### Marks on a grid (`fig`)

Build the grid with `Handmarks.grid({ lo, hi, size, points: [[x, y], ...], line: [[x1, y1], [x2, y2]] })`, then use:

| value | what it draws |
|---|---|
| `riserun:x1:y1:x2:y2` | run arrow across, then rise arrow up or down, labeled |
| `legs:x1:y1:x2:y2` | the right-triangle legs for the distance formula, then `d` |
| `midpoint:x1:y1:x2:y2` | the segment, matching ticks on each half, and `M` at the middle |

## API

- `Handmarks.player(host, script, { markGap, onDone })` returns a player with `play()`, `next()`, `replay()` and `pause()`.
- `Handmarks.mark(stepElement, fx)` draws a single mark on a step you rendered yourself (the step needs a child `svg.hm-fx`).
- `Handmarks.markFigure(figureElement, value)` draws a grid mark.
- `Handmarks.grid(options)` returns a coordinate-grid SVG string.

Animations respect `prefers-reduced-motion`.

## License

[MIT](LICENSE)
