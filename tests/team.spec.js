// The build team (team/, .claude/): every agent, role card and command must point at things that exist.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const names = dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3)).sort();

test('every role except the project manager has an agent, and every agent has a role card', () => {
  expect(names('.claude/agents')).toEqual(names('team/roles').filter(r => r !== 'project-manager'));
});

test('each agent is named after its file, reads its own card and cannot edit files', () => {
  for (const name of names('.claude/agents')) {
    const text = read(`.claude/agents/${name}.md`);
    expect(text, name).toContain(`\nname: ${name}\n`);
    expect(text, name).toMatch(/\nmodel: (opus|sonnet|haiku)\n/);
    expect(text, name).toContain(`team/roles/${name}.md`);
    const tools = text.match(/\ntools: (.+)\n/)[1].split(', ');
    expect(tools, name).not.toContain('Edit');
    expect(tools, name).not.toContain('Write');
  }
});

test('the team review command calls every agent', () => {
  const command = read('.claude/commands/team-review.md');
  for (const name of names('.claude/agents')) expect(command).toContain(name);
});
