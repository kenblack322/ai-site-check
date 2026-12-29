// Timing guard: each previously ReDoS-prone function must handle 50,000 chars of adversarial input in under 200 ms.
import { htmlToText, parseRobots } from '../src/util.mjs';
import { robotsDecision, aiVisibility } from '../src/extra.mjs';

let fail = 0;
const N = 50000;
const rep = (s) => s.repeat(Math.ceil(N / s.length)).slice(0, N);
function timed(name, fn) {
  const t = performance.now();
  try { fn(); } catch (e) { console.log(`FAIL ${name} threw ${e.message}`); fail++; return; }
  const ms = performance.now() - t;
  const good = ms < 200;
  console.log(`${good ? 'PASS' : 'FAIL'} ${name} ${ms.toFixed(1)} ms`);
  if (!good) fail++;
}

const htmlInputs = {
  'unclosed script': rep('<script '),
  'unclosed style': rep('<style>'),
  'lt run': '<'.repeat(N),
  'open tags no close': rep('<a '),
  'bad closing tags': '<script>' + rep('</script x'),
  'amp run': '&' + 'a'.repeat(N - 1),
  'spaces': ' '.repeat(N),
  'open comments': rep('<!--'),
  'comment dash run': '<!--' + '-'.repeat(N - 4),
  'comment double dash': '<!--' + 'a--b'.repeat(Math.ceil(N / 4)).slice(0, N - 4),
  'comment gt run': '<!--' + 'a>'.repeat(Math.ceil(N / 2)).slice(0, N - 4),
  'abrupt empty comments': rep('<!-->'),
  'abrupt dash comments': rep('<!--->'),
};
for (const [k, v] of Object.entries(htmlInputs)) timed(`htmlToText ${k}`, () => htmlToText(v));

const robotsInputs = {
  'key then spaces': 'a' + ' '.repeat(N),
  'colon spaces': 'a:' + ' '.repeat(N),
  'dashes': '-'.repeat(N),
  'many colons': ':'.repeat(N),
};
for (const [k, v] of Object.entries(robotsInputs)) {
  timed(`parseRobots ${k}`, () => parseRobots(v));
  timed(`robotsDecision ${k}`, () => robotsDecision(v, 'GPTBot'));
}

const aiInputs = {
  'hidden style opens': rep('<div style="display:none">'),
  'hidden attr opens': rep('<p hidden '),
  'lt run': '<'.repeat(N),
  'open comments': rep('<!--'),
  'nested hidden': rep('<div hidden><span>'),
  'display spaces': '<div style="display' + ' '.repeat(N),
};
for (const [k, html] of Object.entries(aiInputs)) timed(`aiVisibility html ${k}`, () => aiVisibility({ html, text: 'x'.repeat(500), robotsTxt: null, llmsTxt: null }));
const llmsInputs = { 'link opens': rep(']('), 'http run': rep('http://'), 'paren spaces': '](' + ' '.repeat(N) };
for (const [k, llmsTxt] of Object.entries(llmsInputs)) timed(`aiVisibility llms ${k}`, () => aiVisibility({ html: '', text: '', robotsTxt: null, llmsTxt }));
timed('aiVisibility robots', () => aiVisibility({ html: '', text: '', robotsTxt: robotsInputs['key then spaces'], llmsTxt: null }));

// quick.mjs and scan.mjs text extraction go through htmlToText; sanity check behavior on a normal page.
const page = '<html><head><style>a{}</style><script>var x="<b>";</script></head><body><h1>Hi</h1><noscript>no</noscript><p>a &amp; b</p><script >x</script ></body></html>';
const t = htmlToText(page);
if (t !== 'Hi a b') { console.log(`FAIL htmlToText normal page: "${t}"`); fail++; } else console.log('PASS htmlToText normal page');

const commentCases = [
  ['comment gt before script', '<!-- 2 > 1 <script> --><h1>Visible Title</h1><script>x()</script>', 'Visible Title'],
  ['comment gt before style', '<!-- 2 > 1 <style> --><h1>Visible Title</h1><style>a{}</style>', 'Visible Title'],
  ['comment gt before noscript', '<!-- 2 > 1 <noscript> --><h1>Visible Title</h1><noscript>no</noscript>', 'Visible Title'],
  ['comment hidden text', '<!-- hidden text --><p>Shown</p>', 'Shown'],
  ['comment gt hidden text', '<!-- a > b hidden text --><p>Shown</p>', 'Shown'],
  ['comment unclosed EOF', 'Visible<!-- unclosed comment', 'Visible'],
  ['comment unclosed gt script', 'Visible<!-- a > b <script>hidden', 'Visible'],
  ['comment abrupt >', '<!--><p>Shown</p>', 'Shown'],
  ['comment abrupt ->', '<!---><p>Shown</p>', 'Shown'],
  ['comment empty ---->', '<!----><p>Shown</p>', 'Shown'],
  ['comment bang close --!>', '<!-- hidden --!><p>Shown</p>', 'Shown'],
  ['comment gt bang close --!>', '<!-- a > b --!><p>Shown</p>', 'Shown'],
  ['comment invalid start <!---!>', '<!---!>still hidden --><p>Shown</p>', 'Shown'],
  ['comment triple dash close', '<!-- a ---><p>Shown</p>', 'Shown'],
  ['comment inner double dash', '<!-- a -- b --! c --><p>Shown</p>', 'Shown'],
  ['comment gt inner double dash', '<!-- a > -- b --! c --><p>Shown</p>', 'Shown'],
  ['comment abrupt > before later comment', '<!--><p>Shown</p><!-- end -->', 'Shown'],
  ['comment abrupt -> before later comment', '<!---><p>Shown</p><!-- end -->', 'Shown'],
  ['comment adjacent text', 'a<!--x-->b', 'a b'],
  ['comment empty inline', 'a<!-->b', 'a b'],
  ['comment only unclosed', '<!--', ''],
  ['comment nested opener', '<!-- <!-- --><p>Shown</p>', 'Shown'],
];
for (const [name, input, expected] of commentCases) {
  const got = htmlToText(input);
  if (got !== expected) { console.log(`FAIL htmlToText ${name}: got "${got}", expected "${expected}"`); fail++; }
  else console.log(`PASS htmlToText ${name}`);
}

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
