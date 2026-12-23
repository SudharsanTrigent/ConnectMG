#!/usr/bin/env node
// Checks the map page (NFR1.6, NFR1.8, NFR1.15): the generated module matches a
// fresh generation, and the page holds no console call, no data placeholder, no
// innerHTML, no eval, no key-like value, and the key slot exactly once.
const fs = require('fs');
const { generate, PAGE, MODULE } = require('./build-map');

const SLOT = '__GOOGLE_MAPS_KEY__';

function problems(page, moduleText, expectedModule) {
  const found = [];
  if (moduleText !== expectedModule) {
    found.push('mapPageHtml.ts is out of date: run npm run build:map');
  }
  ['console.', '_PLACEHOLDER', 'innerHTML', 'eval'].forEach(text => {
    if (page.includes(text)) {
      found.push(`the page holds "${text}"`);
    }
  });
  if (/AIza[0-9A-Za-z_-]{8,}/.test(page)) {
    found.push('the page holds a key-like value');
  }
  if (/key=(?!__GOOGLE_MAPS_KEY__)[^&"'\s]+/.test(page)) {
    found.push('the page holds a key= value that is not the key slot');
  }
  const slots = page.split(SLOT).length - 1;
  if (slots !== 1) {
    found.push(`the key slot appears ${slots} times, not once`);
  }
  const otherSlots = page.match(/__[A-Z0-9_]+__/g) || [];
  if (otherSlots.some(text => text !== SLOT)) {
    found.push('the page holds another placeholder');
  }
  return found;
}

module.exports = { problems };

if (require.main === module) {
  const page = fs.readFileSync(PAGE, 'utf8');
  const moduleText = fs.existsSync(MODULE)
    ? fs.readFileSync(MODULE, 'utf8')
    : '';
  const found = problems(page, moduleText, generate());
  found.forEach(text => console.error(`check:map: ${text}`));
  process.exit(found.length === 0 ? 0 : 1);
}
