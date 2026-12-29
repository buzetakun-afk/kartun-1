import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuiltinCharacters } from '../characterCatalog';
import { parseStoryScript } from '../storyScript';

const USER_SCRIPT = `latar: depan rumah
cuaca: malam
musik: misteri
Kuntilanak melayang
Kuntilanak bangga: "Malam ini aku mau bikin warga nangis darah!"
Driver Ojol datang mengendarai sepeda motor dari kiri
Driver Ojol turun dari sepeda motor
Driver Ojol bingung: "Lah, mbak, ini rumah Pak RT bukan pos ronda!"
Kuntilanak marah: "Justru itu, aku mau nagih iuran ronda!"
musik: kaget
Driver Ojol menunjuk: "Hantu kok nagih iuran, mata lu soak?"
Mbak Jamu berjalan dari kanan
Mbak Jamu tersenyum: "Permisi, mau cari siapa, kok rame-rame di depan?"
Kuntilanak gelisah kecil: "Jangan ikut campur, rambutku nyangkut di pagar!"
Mbak Jamu angkat bahu: "Makanya sisiran, mbak, bukan malah ngelayang miring."
Driver Ojol tertawa: "Pantesan dari tadi kayak sapu ijuk nyasar!"
Driver Ojol berteriak: "Pak RT! Ada maling nyamar jadi hantu!"
Mbak Jamu garuk kepala: "Pak RT barusan ngomel pancinya bolong."
Kuntilanak takut: "Pak RT galak banget, mending aku pulang!"
Driver Ojol refleks kaget: "Heh, sandal lu yang sebelah dipake Pak RT ke kondangan!"`;

test('mentioned characters in dialogue never spawn as actors or targets, and upcoming actors do not spawn early', () => {
  const chars = createBuiltinCharacters();
  const pakRt = chars.find((c) => /pak rt/i.test(c.name))!;
  const kunti = chars.find((c) => /kuntilanak/i.test(c.name))!;
  const ojol = chars.find((c) => /driver ojol/i.test(c.name))!;
  const jamu = chars.find((c) => /mbak jamu/i.test(c.name))!;

  const steps = parseStoryScript(USER_SCRIPT, chars);

  // 1. Pak RT is only mentioned inside dialogue quotes — must NEVER appear as actor or target!
  for (const s of steps) {
    assert.notEqual(
      s.actorCharacterId,
      pakRt.id,
      `Pak RT must never be spawned as actor (line: ${s.rawText})`
    );
    assert.notEqual(
      s.targetCharacterId,
      pakRt.id,
      `Pak RT must never be spawned as target (line: ${s.rawText})`
    );
  }

  // 2. Kuntilanak's solo opening dialogue must NOT peek ahead and pull Driver Ojol on stage early!
  const kuntiIntroTalk = steps.find(
    (s) => s.action === 'talk' && s.actorCharacterId === kunti.id
  )!;
  assert.equal(kuntiIntroTalk.targetCharacterId, undefined);

  // 3. First step referencing Driver Ojol must be his motorcycle entrance (prop-use)
  const firstOjolIdx = steps.findIndex(
    (s) => s.actorCharacterId === ojol.id || s.targetCharacterId === ojol.id
  );
  assert.equal(steps[firstOjolIdx].action, 'prop-use');
  assert.equal(steps[firstOjolIdx].enterFrom, 'left');

  // 4. Driver Ojol's first dialogue (mentioning Pak RT) must target Kuntilanak (already on stage)
  const ojolFirstTalk = steps.find(
    (s) => s.action === 'talk' && s.actorCharacterId === ojol.id
  )!;
  assert.equal(ojolFirstTalk.targetCharacterId, kunti.id);

  // 5. First step referencing Mbak Jamu must be her walk-in from right
  const firstJamuIdx = steps.findIndex(
    (s) => s.actorCharacterId === jamu.id || s.targetCharacterId === jamu.id
  );
  assert.equal(steps[firstJamuIdx].enterFrom, 'right');

  // 6. Mbak Jamu's first dialogue must target Driver Ojol (already on stage)
  const jamuFirstTalk = steps.find(
    (s) => s.action === 'talk' && s.actorCharacterId === jamu.id
  )!;
  assert.equal(jamuFirstTalk.targetCharacterId, ojol.id);
});
