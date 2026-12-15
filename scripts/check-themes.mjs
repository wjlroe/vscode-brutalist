// Checks the theme files for colour names that VS Code does not know,
// colour values that are not hex colours, and text with low contrast.
import { readFileSync } from 'node:fs';

// Pinned so the check does not change when VS Code changes its main branch.
const vscodeVersion = '1.150.0';
const knownColoursUrl = `https://raw.githubusercontent.com/microsoft/vscode/${vscodeVersion}/build/lib/stylelint/vscode-known-variables.json`;

const themeFiles = ['themes/Brutalist-color-theme.json', 'themes/Brutalist-dark-color-theme.json'];

// WCAG AA ratios for normal text, and for icons and other non-text parts.
const minContrast = 4.5;
const minIconContrast = 3;

// Every token colour is checked on these backgrounds.
const codeBackgrounds = ['editor.background', 'editor.lineHighlightBackground', 'editor.selectionBackground'];

// Other [text colour, background colour, minimum] pairs to check. The
// minimum is minContrast unless given.
const contrastPairs = [
  ['activityBar.inactiveForeground', 'activityBar.background', minIconContrast],
  ['editor.foreground', 'editor.background'],
  ['editorLineNumber.foreground', 'editor.background'],
  ['editorLineNumber.activeForeground', 'editor.lineHighlightBackground'],
  ['editor.foreground', 'editor.lineHighlightBackground'],
  ['editor.foreground', 'editor.selectionBackground'],
  ['editor.foreground', 'editor.findMatchBackground'],
  ['editor.foreground', 'editor.findMatchHighlightBackground'],
  ['statusBar.foreground', 'statusBar.background'],
  ['statusBarItem.prominentForeground', 'statusBarItem.prominentBackground'],
  ['statusBarItem.prominentHoverForeground', 'statusBarItem.prominentHoverBackground'],
  ['list.activeSelectionForeground', 'list.activeSelectionBackground'],
  ['button.foreground', 'button.background'],
  ['button.secondaryForeground', 'button.secondaryBackground'],
  ['activityBarBadge.foreground', 'activityBarBadge.background'],
];

const hexColour = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

// Theme files may have trailing commas, which VS Code allows.
const readTheme = file => JSON.parse(readFileSync(file, 'utf8').replace(/,(\s*[}\]])/g, '$1'));

const toRgba = hex => {
  let h = hex.slice(1);
  if (h.length <= 4) h = [...h].map(c => c + c).join('');
  const n = parseInt(h.padEnd(8, 'f'), 16);
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, (n & 255) / 255];
};

// See-through colours are drawn over the editor background.
const blend = (rgba, under) => rgba.slice(0, 3).map((c, i) => c * rgba[3] + under[i] * (1 - rgba[3]));

const luminance = rgb =>
  rgb
    .map(c => c / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};


const known = new Set((await (await fetch(knownColoursUrl)).json()).colors);
const problems = [];

for (const file of themeFiles) {
  const theme = readTheme(file);
  const values = [
    ...Object.entries(theme.colors),
    ...theme.tokenColors.flatMap(rule =>
      ['foreground', 'background']
        .filter(key => rule.settings[key])
        .map(key => [`${rule.name} ${key}`, rule.settings[key]]),
    ),
  ];

  for (const name of Object.keys(theme.colors)) {
    if (!known.has(`--vscode-${name.replace(/\./g, '-')}`)) {
      problems.push(`${file}: "${name}" is not a VS Code colour`);
    }
  }

  for (const [name, value] of values) {
    if (!hexColour.test(value)) problems.push(`${file}: "${name}" has value "${value}", not a hex colour`);
  }

  const tokenPairs = theme.tokenColors
    .filter(rule => rule.settings.foreground)
    .flatMap(rule => codeBackgrounds.map(back => [rule.name, rule.settings.foreground, back]));
  const pairs = [
    ...contrastPairs.map(([textName, back, min]) => [textName, theme.colors[textName], back, min]),
    ...tokenPairs,
  ];

  const background = toRgba(theme.colors['editor.background']);
  for (const [textName, text, backgroundName, min = minContrast] of pairs) {
    const back = theme.colors[backgroundName];
    // Pairs this theme does not set use VS Code's defaults, so skip them.
    if (!text || !back) continue;
    const backRgb = blend(toRgba(back), background);
    const ratio = contrast(blend(toRgba(text), backRgb), backRgb);
    if (ratio < min) {
      problems.push(
        `${file}: ${textName} (${text}) on ${backgroundName} (${back}) has contrast ${ratio.toFixed(2)}, below ${min}`,
      );
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Checked ${themeFiles.length} themes: no problems.`);
