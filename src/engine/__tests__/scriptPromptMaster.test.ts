import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMasterScriptPrompt,
  PROMPT_FORMULAS,
  resolveEffectiveFormula,
  type PromptFormulaId,
} from '../scriptPromptMaster';
import { createBuiltinCharacters } from '../characterCatalog';
import { parseStoryScript } from '../storyScript';

function extractExampleBlock(prompt: string): string {
  const marker = '# 8. CONTOH NASKAH';
  const idx = prompt.indexOf(marker);
  assert.ok(idx !== -1, 'Prompt must contain section # 8');
  const afterHeader = prompt.indexOf('\n', idx);
  const end = prompt.indexOf('\n\n# 9.', afterHeader);
  assert.ok(afterHeader !== -1 && end !== -1, 'Section # 8 must be followed by # 9');
  return prompt.slice(afterHeader + 1, end).trim();
}

test('resolveEffectiveFormula automatically picks the best comedy formula', () => {
  assert.equal(resolveEffectiveFormula('auto', 'lucu', false, 'Biduan berubah jadi Kuntilanak'), 'transformasi');
  assert.equal(resolveEffectiveFormula('auto', 'horor_lucu', false, 'Jaga ronda'), 'horor_apes');
  assert.equal(resolveEffectiveFormula('auto', 'lucu', true, 'Nongkrong di kuburan'), 'horor_apes');
  assert.equal(resolveEffectiveFormula('auto', 'lucu', false, 'Salah paham paket COD'), 'salah_paham');
  assert.equal(resolveEffectiveFormula('auto', 'lucu', false, 'Utang bakso 2 ribu'), 'pelit_modus');
  assert.equal(resolveEffectiveFormula('auto', 'lucu', false, 'Telur gosong di dapur'), 'ngeles');
  assert.equal(resolveEffectiveFormula('pelit_modus', 'horor_lucu', true, 'Hantu'), 'pelit_modus');
});

test('buildMasterScriptPrompt enforces anchor rule, pantang setuju, blacklist, grouped movements, and morph syntax', () => {
  const allChars = createBuiltinCharacters();
  const prompt = buildMasterScriptPrompt({
    characters: allChars,
    topic: 'Sandal jepit putus',
    tone: 'lucu',
    formula: 'ngeles',
    maxScenes: 1,
  });

  assert.match(prompt, /1 Benda \/ Masalah Jangkar/i);
  assert.match(prompt, /PANTANG SETUJU/i);
  assert.match(prompt, /BLACKLIST KALIMAT GARING/i);
  assert.match(prompt, /Reaksi Terpojok \/ Ngeles/);
  assert.match(prompt, /Reaksi Syok \/ Skakmat/);
  assert.match(prompt, /Gerakan situasional/);
  assert.match(prompt, /berubah jadi/);
  assert.match(prompt, /berubah balik/);
  assert.match(prompt, /Pocong melompat/i);
  assert.match(prompt, /Kuntilanak melayang/i);
  assert.match(prompt, /musik: mati/);
  assert.match(prompt, /Ikan Koki \(alias: Ikan Koki \| wujud: ikan hias oranye \(hewan\) \| sifat: pelupa, panikan lucu/);
  assert.match(prompt, /Nama yang hanya disebut di dalam tanda kutip dialog/);
  assert.match(prompt, /gerobak \(hanya munculkan di panggung\)/);
  assert.match(prompt, /meja \(hanya munculkan di panggung\)/);
  assert.match(prompt, /Rumah & Interior/);
  assert.match(prompt, /Jalan & Kota/);
  assert.match(prompt, /Alam & Luar Ruangan/);
  assert.match(prompt, /Klasik & Panggung/);
  assert.match(prompt, /cuaca: sorot/);
  assert.match(prompt, /shot: atas/);
  assert.match(prompt, /berlari bareng/);
  assert.match(prompt, /Ekspresi Resmi \(19\)/);
  assert.match(prompt, /`kedip sebelah` \(menggoda\/kode\)/);

  const defaultAutoPrompt = buildMasterScriptPrompt({
    characters: allChars,
    tone: 'lucu',
    formula: 'auto',
    topic: 'Telur dadar gosong',
  });
  assert.match(defaultAutoPrompt, /Formula Plot Terpilih\*\*: \*\*Ngeles Bertingkat/);
});

test('all comedy formula examples parse cleanly via parseStoryScript and stay structured', () => {
  const allChars = createBuiltinCharacters();
  const sampleCast = allChars.filter((c) =>
    /biduan|budi|sari|kuntilanak|pocong/i.test(c.name)
  );
  const formulas: Exclude<PromptFormulaId, 'auto'>[] = [
    'ngeles',
    'horor_apes',
    'salah_paham',
    'transformasi',
    'pelit_modus',
  ];

  for (const formula of formulas) {
    for (const maxScenes of [1, 2] as const) {
      const prompt = buildMasterScriptPrompt({
        characters: sampleCast,
        formula,
        tone: formula === 'horor_apes' ? 'horor_lucu' : 'lucu',
        maxScenes,
      });

      const example = extractExampleBlock(prompt);
      const lines = example.split('\n').filter((l) => l.trim().length > 0);
      assert.ok(lines.length >= 10, `Formula ${formula} (maxScenes=${maxScenes}) example too short`);
      assert.match(lines[0], /^latar:\s+/, `Formula ${formula} must open with latar:`);
      assert.ok(example.includes('musik: mati'), `Formula ${formula} must include musik: mati timing cue`);

      const steps = parseStoryScript(example, sampleCast);
      assert.ok(steps.length >= lines.length - 1, `Formula ${formula} dropped unexpected lines (${steps.length} vs ${lines.length})`);

      if (formula === 'transformasi') {
        const transformSteps = steps.filter((s) => s.action === 'transform');
        assert.ok(
          transformSteps.length >= 2,
          `Transformasi example (maxScenes=${maxScenes}) should parse both transform into and transform back steps`
        );
        assert.ok(
          transformSteps.some((s) => !s.transformBack && Boolean(s.targetCharacterId)),
          'Transformasi example must have a forward morph step'
        );
        assert.ok(
          transformSteps.some((s) => s.transformBack === true),
          'Transformasi example must have a revert morph step'
        );
      }
    }
  }
});

test('PROMPT_FORMULAS contains all expected presets with concise Indonesian hints', () => {
  const ids = PROMPT_FORMULAS.map((f) => f.id);
  assert.deepEqual(ids, [
    'auto',
    'ngeles',
    'horor_apes',
    'salah_paham',
    'transformasi',
    'pelit_modus',
  ]);
  for (const f of PROMPT_FORMULAS) {
    assert.ok(f.label.length > 0);
    assert.ok(f.shortHint.length > 0);
    assert.ok(f.setupRule.length > 0);
    assert.ok(f.escalationRule.length > 0);
    assert.ok(f.twistRule.length > 0);
  }
});
