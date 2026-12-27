import type { BackgroundPresetId, CharacterAsset } from '../types/puppet';
import { BACKGROUND_PRESETS } from './backgrounds';
import { BUILTIN_PROPS } from './propsCatalog';
import { MOOD_MUSIC_LIST } from './moodMusic';
import { getShortCharacterName } from './storyScript';

export type PromptToneId =
  | 'lucu'
  | 'horor_lucu'
  | 'edukasi'
  | 'drama'
  | 'petualangan'
  | 'bebas';

export const PROMPT_TONES: ReadonlyArray<{ id: PromptToneId; label: string; guide: string }> = [
  {
    id: 'lucu',
    label: 'Lucu / Komedi',
    guide: 'Tempo cepat, dialog pendek saling menyahut, eskalasi alasan ngeles makin konyol, ditutup punchline callback (bukan "haha yaudah").',
  },
  {
    id: 'horor_lucu',
    label: 'Horor Lucu',
    guide: 'Awalnya sok seram (malam/petir/tegang), tapi langsung terbongkar masalah receh atau sifat penakut/gaptek hantunya sehingga bikin ngakak.',
  },
  {
    id: 'edukasi',
    label: 'Edukasi',
    guide: 'Informatif lewat konflik ringan & contoh lucu, tidak menggurui, dialog akrab sehari-hari.',
  },
  {
    id: 'drama',
    label: 'Drama Ringan',
    guide: 'Emosional wajar & ekspresif, salah paham nyata yang menyentuh lalu selesai hangat tanpa lebay.',
  },
  {
    id: 'petualangan',
    label: 'Petualangan',
    guide: 'Ada misi jelas, rintangan bertahap yang makin menegangkan, kerja sama antar tokoh, dan akhir memuaskan.',
  },
  {
    id: 'bebas',
    label: 'Bebas',
    guide: 'Sesuaikan gaya dengan ide cerita, tetap jaga dialog natural dan alur rapat dari awal sampai akhir.',
  },
];

export interface MasterPromptOptions {
  characters: CharacterAsset[];
  selectedCharacterIds?: string[];
  topic?: string;
  tone?: PromptToneId;
  targetLines?: number;
  openingBackground?: Exclude<BackgroundPresetId, 'custom'> | 'auto';
  maxScenes?: 1 | 2 | 3;
}

const MOVEMENT_PROMPT_LIST = [
  'berjalan',
  'berlari',
  'melompat',
  'melambai',
  'menari',
  'diam',
  'berhenti',
  'mengangguk',
  'menggeleng',
  'menunjuk',
  'duduk',
  'tepuk tangan',
  'angkat bahu',
  'tangan di dagu',
  'terjatuh',
  'membungkuk',
  'tidur',
  'gemetar',
  'hentak kaki',
  'bersorak',
  'mengendap-endap',
  'memukul',
  'menendang',
  'jongkok',
  'bersila',
  'merangkak',
  'rebahan',
  'mati',
  'pingsan',
  'terpeleset',
  'terbang',
  'melayang',
  'berenang',
  'salto',
  'berguling',
  'sujud',
  'bertapa',
  'hormat',
  'kuda-kuda',
  'mendayung',
  'mundur',
  'ngacir',
  'kabur',
  'dorong',
  'tarik',
  'garuk kepala',
  'tutup muka',
  'pegang perut',
  'pamer otot',
  'angkat tangan',
  'tangan pinggang',
  'goyang pinggul',
  'duduk sedih',
  'lari panik',
  'teriak ke atas',
  'menguap',
  'mengintip',
  'mendengarkan',
  'menjelaskan',
  'condong mendekat',
  'refleks kaget',
  'gelisah kecil',
  'goyang santai',
]

const EXPRESSION_PROMPT_LIST = [
  'normal',
  'senang',
  'tersenyum',
  'marah',
  'sedih',
  'terkejut',
  'berkedip',
  'tertawa',
  'menangis',
  'takut',
  'bingung',
  'berpikir',
  'malu',
  'jatuh cinta',
  'mengantuk',
  'jijik',
  'bangga',
  'kesakitan',
  'kedip sebelah',
];

const BG_PROMPT_KEYWORD: Record<string, string> = {
  depan_rumah: 'depan rumah',
  dalam_rumah: 'dalam rumah',
  ruang_tamu: 'ruang tamu',
  room: 'kamar tidur',
  dapur: 'dapur',
  kantor: 'ruang kerja',
  pinggir_jalan: 'pinggir jalan',
  pasar: 'pasar',
  warung: 'warung',
  halaman_sekolah: 'halaman sekolah',
  kelas: 'kelas sekolah',
  taman_kota: 'taman kota',
  sawah: 'sawah',
  pantai: 'pantai',
  hutan: 'hutan tropis',
  gunung: 'puncak gunung',
  sungai: 'sungai',
  kuburan: 'kuburan',
  masjid: 'masjid',
  kafe: 'kafe',
  angkringan: 'angkringan malam',
  rumah_sakit: 'rumah sakit',
  kantor_polisi: 'kantor polisi',
  stasiun: 'stasiun',
  mall: 'mall',
  perpustakaan: 'perpustakaan',
  lapangan: 'lapangan bola',
  bioskop: 'bioskop',
  bengkel: 'bengkel',
  kelir: 'kelir wayang',
  night: 'malam',
  sky: 'langit siang',
  studio: 'studio gelap',
};

function getCharacterRoleHint(shortName: string): string {
  const n = shortName.toLowerCase();
  if (n.includes('pocong')) return 'alias: Pocong / Poci | sifat: sok seram tapi ribet sendiri karena lompat/tali lepas, ngomong agak polos & dramatis';
  if (n.includes('kuntilanak')) return 'alias: Kuntilanak / Kunti / Mbak Kunti | sifat: sok misterius & suka ketawa seram, tapi gampang baper/ribet soal rambut & kerja lembur';
  if (n.includes('tuyul')) return 'alias: Tuyul | sifat: tengil, ceplas-ceplos, licik kecil tapi gampang keceplosan soal duit receh';
  if (n.includes('polisi')) return 'alias: Polisi | sifat: tegas, serius banget (straight man), bikin lucu karena menanggapi hal konyol secara prosedur resmi';
  if (n.includes('tentara')) return 'alias: TNI | sifat: disiplin kaku, gaya komando untuk masalah sepele';
  if (n.includes('pemadam')) return 'alias: Damkar | sifat: sigap berlebihan, semua masalah dianggap kondisi darurat';
  if (n.includes('satpam')) return 'alias: Satpam | sifat: sok waspada, suka curiga hal receh, tapi gampang panik';
  if (n.includes('hakim')) return 'alias: Hakim | sifat: super resmi & formal, memvonis masalah remeh seperti sidang besar';
  if (n.includes('dokter')) return 'alias: Dokter | sifat: tenang tapi diagnosisnya bikin kaget/nyeletuk logis';
  if (n.includes('perawat')) return 'alias: Perawat | sifat: ramah tapi tegas soal aturan & jadwal';
  if (n.includes('guru')) return 'alias: Guru | sifat: teliti, suka ngetes/nyindir halus kayak di kelas';
  if (n.includes('koki')) return 'tulis tepat: Koki | sifat: perfeksionis soal rasa, gampang emosi kalau makanan diacak-acak';
  if (n.includes('proyek')) return 'alias: Proyek / Tukang | sifat: ceplas-ceplos, praktis, sering komen asal tapi ada benarnya';
  if (n.includes('ojol')) return 'alias: Ojol | sifat: buru-buru kejar rating bintang 5, bahasa jalanan akrab';
  if (n.includes('petani')) return 'alias: Petani | sifat: kalem, logis sederhana, nyeletuk santai';
  if (n.includes('pedagang')) return 'alias: Pedagang | sifat: jago nawar, perhitungan banget, takut rugi seribu perak';
  if (n.includes('anak sd')) return 'alias: Anak SD / Murid | sifat: polos, kepo, pertanyaan tajam bikin orang dewasa mati kutu';
  if (n.includes('nenek')) return 'alias: Nenek | sifat: santai, rada nyelekit, pengalaman hidupnya bikin kicep';
  if (n.includes('darma')) return 'sifat: bapak-bapak bijak tapi kadang ikut ngeles & pelit tipis';
  if (n.includes('budi')) return 'sifat: percaya diri berlebihan, banyak alasan ngeles, biang masalah';
  if (n.includes('sari')) return 'sifat: cepat sadar kejanggalan, logis, tukang skakmat & sarkas halus';
  if (n.includes('raka')) return 'sifat: sok keren & kalem, tapi jaim kalau ketahuan salah';
  if (n.includes('dewi')) return 'sifat: anggun di luar, pedas/menohok kalau sudah kesal';
  if (n.includes('sunny')) return 'sifat: ceria, polos, antusias kadang salah tangkap';
  if (n.includes('kucing')) return 'alias: Kucing / Meong | sifat: cuek, songong, cuma peduli makan & tidur';
  if (n.includes('sapi')) return 'sifat: lambat tapi nyeletuk polos & nggak nyangka';
  if (n.includes('burung')) return 'sifat: heboh, bawel, suka gosip cepat';
  if (n.includes('ikan')) return 'sifat: pelupa, panikan lucu';
  return '';
}

export function buildMasterScriptPrompt(options: MasterPromptOptions): string {
  const {
    characters,
    selectedCharacterIds,
    topic = '',
    tone = 'lucu',
    targetLines = 25,
    openingBackground = 'auto',
    maxScenes = 1,
  } = options;

  const hasExplicitSelection = Boolean(
    selectedCharacterIds && selectedCharacterIds.length > 0
  );
  const allowedChars = hasExplicitSelection
    ? characters.filter((c) => selectedCharacterIds!.includes(c.id))
    : characters;

  const safeChars = allowedChars.length > 0 ? allowedChars : characters;
  const toneMeta = PROMPT_TONES.find((t) => t.id === tone) ?? PROMPT_TONES[0];

  const charLines = safeChars.map((c) => {
    const shortName = getShortCharacterName(c.name);
    const hint = getCharacterRoleHint(shortName);
    return `- ${shortName}${hint ? ` (${hint})` : ''}`;
  });

  const bgLines = BACKGROUND_PRESETS.map(
    (bg) => `- latar: ${BG_PROMPT_KEYWORD[bg.id] ?? bg.label.toLowerCase()}  (${bg.label})`
  );

  const musicLines = MOOD_MUSIC_LIST.map(
    (m) => `- musik: ${m.id}  (${m.label} — ${m.desc})`
  );

  const vehicles = BUILTIN_PROPS.filter((p) => p.category === 'kendaraan')
    .map((p) => p.label.toLowerCase())
    .join(', ');
  const heldItems = BUILTIN_PROPS.filter((p) => p.category === 'pegangan')
    .map((p) => `${p.label.toLowerCase()}${p.supportsText ? ' (bisa teks "...")' : ''}`)
    .join(', ');
  const furniture = BUILTIN_PROPS.filter((p) => p.category === 'perabot')
    .map((p) => p.label.toLowerCase())
    .join(', ');
  const scenery = BUILTIN_PROPS.filter((p) => p.category === 'benda')
    .map((p) => p.label.toLowerCase())
    .join(', ');

  const sampleA = getShortCharacterName(safeChars[0]?.name ?? 'Budi');
  const sampleB = getShortCharacterName(safeChars[1]?.name ?? safeChars[0]?.name ?? 'Sari');

  const topicBlock = topic.trim()
    ? topic.trim()
    : '[ISI IDE / TOPIK CERITA DI SINI]';

  const openingBgKeyword =
    openingBackground !== 'auto'
      ? BG_PROMPT_KEYWORD[openingBackground] ?? openingBackground.replace(/_/g, ' ')
      : null;

  const openingBgRule = openingBgKeyword
    ? `- **BARIS KE-1 WAJIB**: \`latar: ${openingBgKeyword}\` (harus muncul paling awal sebelum karakter masuk!).`
    : '- **BARIS KE-1 WAJIB**: `latar: <lokasi awal>` yang paling pas dengan cerita (contoh: `latar: warung` atau `latar: depan rumah`).';

  const exampleOpeningBg = openingBgKeyword ?? 'warung';

  const sceneLimitRule =
    maxScenes === 1
      ? '- **BATAS LOKASI (WAJIB): GUNAKAN 1 LATAR SAJA DARI AWAL SAMPAI AKHIR.** Dilarang mengganti `latar:` di tengah cerita. Bangun konflik, dialog, dan puncak cerita sampai tuntas di lokasi tersebut!'
      : `- **BATAS LOKASI (WAJIB): MAKSIMAL ${maxScenes} LATAR SAJA.** Jangan berpindah-pindah lokasi! Pindah latar HANYA jika cerita benar-benar mengharuskan tokoh berangkat ke tempat lain, dan sebelum \`latar:\` baru WAJIB ada dialog alasan pindah tempat (misal: "Ayo kita cek ke warung!").`;

  const castLimitRule = hasExplicitSelection
    ? `- **FOKUS KARAKTER**: Gunakan hanya karakter yang tercantum (${safeChars.length} tokoh) secara konsisten dari awal sampai akhir.`
    : '- **FOKUS KARAKTER**: Pilih **2–3 karakter utama saja** dari daftar di bawah yang paling cocok dengan ide cerita. Jangan memasukkan tokoh cameo acak hanya untuk meramaikan adegan!';

  const hasGhostCast = safeChars.some((c) =>
    /pocong|kuntilanak|tuyul|hantu/i.test(c.name)
  );
  const isHorrorComedy =
    tone === 'horor_lucu' ||
    (tone === 'lucu' && (hasGhostCast || /pocong|kunti|tuyul|hantu|setan|kuburan|malam/i.test(topic)));

  const exampleLines = isHorrorComedy
    ? maxScenes >= 2
      ? `latar: kuburan
cuaca: malam
musik: misteri
${sampleA} mengendap-endap
${sampleA} takut: "Duh, kok aku yang nakutin malah merinding sendiri ya?"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Ngapain kamu sembunyi di belakang nisan?"
${sampleA} malu: "Tali kepalaku lepas, nggak kelihatan serem kalau kayak kelinci."
musik: kaget
${sampleA} terkejut: "Eh, jangan lihatin! Bantu iketin dulu bentar!"
${sampleB} tertawa: "Yaudah, ayo ke warung depan pinjem karet gelang."
latar: warung
cuaca: cerah
musik: lucu
${sampleA} berjalan
${sampleB} menunjuk
${sampleB} bangga: "Tuh karetnya, tapi jangan dipasang warna pink ya."
${sampleA} senang: "Bodo amat! Yang penting kepala nggak kebuka lagi!"
musik: mati
cuaca: sorot
${sampleB} berpikir: "Masalahnya... itu tadi bukan karet gelang, itu tali bra jemuran."
musik: kaget
${sampleA} lari panik: "PANTESAN DARI TADI WANGI PEWANGI!"`
      : `latar: ${openingBgKeyword ?? 'kuburan'}
cuaca: malam
musik: misteri
${sampleA} mengendap-endap
${sampleA} bangga: "Malam ini aku harus nakutin orang biar nggak dikatain pensiun!"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Lah, kamu berdiri di sini dari jam tujuh nunggu siapa?"
${sampleA} marah: "Ya nunggu manusia lewat lah, masa nunggu kurir paket!"
musik: degdegan
${sampleB} berpikir: "Masalahnya warga sini udah pindah ke grup WhatsApp, nggak ada yang lewat."
musik: mati
cuaca: sorot
${sampleA} terkejut: "Ha? Jadi aku dandan serem dua jam buat ditonton nyamuk?"
${sampleB} tertawa: "Mending kita pulang aja, besok coba jam pulang kerja."
${sampleA} kesakitan: "Nggak bisa, kakiku kram gara-gara latihan melompat di tempat!"
${sampleB} angkat bahu: "Yaudah, biar aku fotoin dulu buat status biar nggak rugi."
musik: kaget
${sampleA} marah: "JANGAN! Nanti kelihatan sandal jepitku yang ketinggalan satu!"
${sampleB} tertawa: "Udah kefoto, ternyata hantu pun suka salah ukuran!"`
    : maxScenes >= 2
      ? `latar: ${exampleOpeningBg}
musik: santai
${sampleA} garuk kepala
${sampleA} bingung: "Kok dompetku tinggal struk parkir doang ya?"
${sampleB} mendekati ${sampleA}
${sampleB} bangga: "Tenang, aku udah traktir bakso buat kita berdua."
${sampleA} senang: "Serius?! Akhirnya kamu nggak pelit lagi!"
${sampleB} malu: "Cuma... aku tadi bayarnya pakai nama kamu."
musik: kaget
${sampleA} terkejut: "LAH?! Kamu ngutang atas namaku?!"
${sampleB} angkat bahu: "Biar kamu ada alasan kerja keras bulan ini!"
${sampleA} marah: "Ayo ke pasar sekarang, aku balikin utangmu!"
latar: pasar
musik: degdegan
${sampleA} berjalan
${sampleB} mundur
${sampleB} takut: "Tunggu, tadi aku bilangnya aku ini sepupu jauhmu."
musik: mati
cuaca: sorot
${sampleA} berpikir: "Pantesan abangnya senyum lebar pas lihat dompetku."
${sampleB} lari panik: "KABUR! Namaku juga udah di-blacklist!"`
      : `latar: ${exampleOpeningBg}
musik: santai
${sampleA} duduk di kursi
${sampleA} garuk kepala
${sampleA} bingung: "Kok bau gosong ya? Kamu lagi masak apa?"
${sampleB} mendekati ${sampleA}
${sampleB} bangga: "Telur dadar spesial resep rahasia!"
${sampleA} berpikir: "Rahasianya apaan, kok asapnya sampai kayak konser?"
musik: degdegan
${sampleB} malu: "Tadi aku niatnya cuma ditinggal bentar buat balas chat."
${sampleA} marah: "Bentar itu lima menit, bukan setengah jam!"
${sampleB} angkat bahu: "Tapi bagian pinggirnya masih aman kok, nggak item semua."
musik: mati
cuaca: sorot
${sampleA} menunjuk
${sampleA} jijik: "Ini bukan gosong lagi, ini udah bisa dipakai buat nulis di papan tulis!"
musik: kaget
${sampleB} terkejut: "Eh, beneran bisa nulis?!"
${sampleA} menggeleng: "Udah, buang! Terus kamu tanggung jawab pesenin makan."
${sampleB} tertawa: "Siap! Mau ku-pesan di tempat yang sama kayak kemarin?"
${sampleA} marah: "JANGAN! Kemarin yang masak juga kamu!"`;

  const beatStart = Math.max(3, Math.round(targetLines * 0.18));
  const beatMid = Math.max(beatStart + 4, Math.round(targetLines * 0.72));

  return `Kamu adalah penulis skenario komedi pendek (gaya sketsa TikTok/Shorts Indonesia) untuk **Personal 2D/2.5D Puppet Studio**.
Tujuan UTAMA: tulis **1 cerita yang UTUH, NYAMBUNG 100%, CEPAT, dan BENERAN LUCU** (bukan dialog datar, bukan bahasa AI kaku, bukan obrolan muter-muter).

# 0. RENCANAKAN DALAM PIKIRAN DULU (JANGAN DITULIS KE OUTPUT!)
Sebelum mulai menulis baris ke-1, pastikan kamu sudah menentukan:
1. **Premis & Kontras**: situasi normal apa yang langsung jadi aneh/salah paham?
2. **Benang Merah Konflik**: 1 masalah kecil yang dibahas terus dari awal sampai akhir (DILARANG ganti topik!).
3. **1 Detail Pancingan (*Setup*)**: detail kecil di awal/tengah yang nanti dibalik jadi **punchline pamungkas (*Callback*)** di baris terakhir.
4. **Sifat Kontras**: pasangkan tokoh serius/logis vs tokoh ngeles/polos/panikan biar gesekan dialognya langsung hidup!

# 1. ATURAN ANTI-GARING & DIALOG NYAMBUNG (WAJIB!)
${sceneLimitRule}
${castLimitRule}
- **WAJIB RANTAI SAHUT-MENYAHUT (Hook → Balas → Eskalasi)**:
  Setiap baris dialog B **WAJIB langsung menjawab, menyanggah, menuduh balik, atau salah paham** terhadap kata terakhir / inti kalimat A sebelumnya!
  - Contoh SALAH (gak nyambung): A: "Dompetku hilang!" → B: "Hari ini panas banget ya."
  - Contoh BENAR (nyambung & naik): A: "Dompetku hilang!" → B: "Tenang, udah kuamanin." → A: "Bagus! Balikin." → B: "Maksudku udah kuamanin buat bayar parkir."
- **RITME DIALOG MANUSIAWI**: jangan paksa semua baris sama pendek. Campurkan respons singkat (2–5 kata), kalimat biasa (6–12 kata), dan sesekali kalimat lebih panjang ketika tokoh sedang menjelaskan atau gugup. Biarkan tokoh berhenti, mengoreksi ucapan, mengulang kata, atau menyela secara wajar. Hindari setiap kalimat terdengar seperti punchline.
- **IKUTI 4 BABAK KETAT**:
  1. **Pembukaan (baris 1–${beatStart})**: langsung masuk ke kejadian/masalah aneh — jangan basa-basi "Halo apa kabar / Lagi ngapain".
  2. **Masalah & Salah Paham**: munculkan fakta janggal, tuduhan, atau kebohongan kecil yang langsung bikin satu tokoh terpojok.
  3. **Eskalasi 3 Tingkat (sampai baris ~${beatMid})**: setiap kali ketahuan, tokoh yang salah memberi **alasan ngeles yang makin konyol/nggak masuk akal**, sementara lawannya makin kesal/bingung.
  4. **Puncak (*Punchline Callback*) & Ending Tegas**: tutup tepat di puncak tawa/skakmat menggunakan detail dari awal cerita! **Jangan memperpanjang obrolan setelah punchline kena.**
- **DAFTAR KALIMAT GARING YANG DILARANG**:
  - DILARANG basa-basi pembuka: *"Halo, lagi ngapain?"*, *"Eh kamu udah datang"*, *"Wah cuacanya cerah ya"*.
  - DILARANG respon kosong: *"Oh gitu ya"*, *"Iya bener banget"*, *"Haha lucu sekali"*, *"Yaudah deh"*.
  - DILARANG ending template basi: *"Besok kamu traktir ya"*, *"Yang penting kita tetap berteman"*, *"Ayo kita jajan bareng"*, *"Ternyata semua cuma salah paham haha"*.
- **GUNAKAN KONTRAS & TIMING VISUAL/AUDIO**:
  - Gunakan \`musik: mati\` tepat **1 baris sebelum punchline / skakmat** untuk efek hening *awkward*!
  - Pasangkan \`cuaca: sorot\` saat ada pengakuan konyol atau tuduhan telak, dan \`cuaca: petir\` / \`musik: kaget\` tepat di momen keceplosan!
  - Sisipkan aksi reaksi fisik yang kocak (\`garuk kepala\`, \`mundur\`, \`lari panik\`, \`tutup muka\`, \`terjatuh\`, \`pingsan\`, \`mengendap-endap\`, \`ngacir\`) agar komedinya **kelihatan di layar**, bukan cuma ngomong berdiri kaku.
- **BAHASA LISAN ASLI INDONESIA**: pakai kosakata santai seperti *"lah"*, *"kok"*, *"bukan gitu"*, *"pantesan"*, *"masa iya"*, *"ya ampun"*, *"anjir/buset"* (opsional ramah), *"nggak"*, *"gimana sih"* — hindari kalimat terjemahan kaku seperti *"Hal itu membuatku sangat terkejut"*.
- **DIALOG SEPERTI OBROLAN NYATA (SANGAT PENTING)**:
  - Tulis seolah dua orang Indonesia sedang berbicara spontan, bukan sedang membaca naskah, pidato, artikel, atau menjelaskan materi.
  - Gunakan kontraksi lisan yang wajar: 'eh', 'lho', 'lah', 'kok', 'bentar', 'enggak/nggak', 'udah', 'gitu', 'kayak', 'serius?', sesuai karakter dan daerah. Jangan menjejalkan slang di setiap kalimat.
  - Variasikan panjang respons. Sisipkan respons kecil yang realistis ('Hah?', 'Terus?', 'Lah, kok?'), jeda berpikir ('Eee...'), koreksi diri ('Bukan, maksudku...'), dan kalimat yang terpotong saat disela. Jangan membuat setiap baris menjadi kalimat sempurna.
  - Setiap tokoh punya kosakata, panjang kalimat, tingkat kesopanan, dan cara menghindar yang konsisten. Jangan semua tokoh terdengar seperti satu penulis.
  - Sisipkan momen mendengar dan bereaksi tanpa selalu membalas dengan kalimat panjang. Beri ruang hening setelah kejutan atau sebelum punchline.
  - Hindari kata-kata formal seperti 'oleh karena itu', 'dengan demikian', 'saya merasa bahwa', kecuali memang sesuai profesi/karakter.
- **ARAHAN AKTING PER DIALOG**: sebelum dialog, pilih ekspresi dan satu gerakan yang masuk akal. Gunakan gerakan mikro seperti mendengarkan, menjelaskan, condong mendekat, refleks kaget, gelisah kecil, dan goyang santai; jangan mengulang gerakan yang sama terus-menerus. Beri reaksi nonverbal pada tokoh yang sedang mendengar.
- **JANGAN PADATKAN CERITA**: target baris adalah perkiraan, bukan kewajiban mengisi semua ruang. Sisakan beat reaksi, jeda, tatapan, dan gerakan kecil agar adegan punya napas. Satu gagasan utama per kalimat.
- **OUTPUT UNTUK PENGISI SUARA**: gunakan tanda baca alami. Koma untuk jeda ringan, elipsis secukupnya untuk ragu/berpikir, tanda tanya untuk intonasi bertanya, dan tanda seru hanya untuk emosi yang benar-benar kuat. Jangan menulis instruksi emosi di dalam tanda kutip dialog.
- **DISIPLIN PROPERTI**: pakai **maksimal 1–2 properti** yang benar-benar jadi sumber masalah/bahan lawakan.
- **MUSIK LATAR / SUASANA**: sisipkan **3–5 baris \`musik: ...\`** pada pergantian tensi (pembuka → tegang/misteri → \`musik: mati\` sebelum punchline → \`musik: kaget\` pas kena!).${
    isHorrorComedy
      ? '\n- **ATURAN KHUSUS HOROR LUCU**: Jangan cuma bilang "aku hantu seram, takut nggak?". Bikin hantunya punya **masalah manusiawi yang receh** (salah kostum, sandal ketinggalan, takut kecoa, lupa bawa duit, kuota habis, capek lembur) sehingga kontras horor vs recehnya langsung pecah!'
      : ''
  }

# 2. ATURAN TEKNIS PARSER (JANGAN DILANGGAR)
- **Panggung selalu dimulai KOSONG TOTAL** (0 karakter, 0 properti). Hanya karakter yang kamu sebut yang akan masuk ke panggung.
${openingBgRule}
- **Tulis HANYA isi naskah** di dalam satu blok teks polos. Tanpa judul, tanpa pembuka/penutup, tanpa nomor urut, tanpa bullet, tanpa **bold**, tanpa narasi dalam tanda kurung \`(...)\`.
- **1 baris = 1 adegan.**
- **DILARANG memanggil karakter, latar, atau properti di luar daftar resmi di bawah.**
- **Jangan gunakan kata sambung** \`lalu\`, \`kemudian\`, \`setelah itu\`, atau tanda titik koma \`;\` dalam satu baris aksi/dialog karena parser akan memotong baris tersebut.
- Saat latar berganti (\`latar: ...\`), properti yang ditinggal/diparkir otomatis dibersihkan, sedangkan properti yang sedang dipegang/dinaiki karakter tetap terbawa.
- Untuk memunculkan benda di panggung, **tulis kata \`munculkan\`** (JANGAN \`memunculkan\`).
- Dialog WAJIB memakai format: \`NamaKarakter: "Kalimat dialog"\` atau \`NamaKarakter ekspresi: "Kalimat dialog"\` (**maksimal 6–13 kata**, pendek & nendang agar tempo komedi hidup!).
- Jangan mencampur 2 properti atau 2 latar dalam 1 baris yang sama.
- Jika memang berpindah lokasi (sesuai batas lokasi), taruh perintah \`latar: ...\` di baris sendiri.
- Perintah musik latar (\`musik: ...\`) wajib ditulis **di baris sendiri**, terpisah dari dialog atau aksi.

# 3. KARAKTER YANG BOLEH DIPAKAI (HANYA DAFTAR INI)
${charLines.join('\n')}

# 4. LATAR BELAKANG YANG TERSEDIA (TARUH 1 BARIS SENDIRI)
${bgLines.join('\n')}

# 4B. MUSIK LATAR / SUASANA YANG TERSEDIA (TARUH 1 BARIS SENDIRI)
${musicLines.join('\n')}
- Catatan: \`musik: kaget\` adalah efek kejutan pendek (*jeng!*) dan tidak mematikan musik sebelumnya secara permanen. Gunakan \`musik: mati\` bila butuh momen benar-benar hening.
- **Cuaca / Pencahayaan opsional (taruh 1 baris sendiri)**: \`cuaca: cerah\`, \`cuaca: hujan\`, \`cuaca: petir\`, \`cuaca: senja\`, \`cuaca: malam\`, \`cuaca: salju\`, \`cuaca: sorot\` (lampu sorot dramatis ke pembicara).

# 5. PROPERTI 2D/2.5D YANG TERSEDIA (OPSIONAL — PAKAI SEPERLUNYA)
- **Kendaraan** (naik/datang & turun): ${vehicles}
- **Pegangan** (pegang/bawa & taruh/lepas): ${heldItems}
- **Perabot** (duduk/berdiri atau munculkan): ${furniture}
- **Benda Panggung** (munculkan): ${scenery}

# 6. POLA PERINTAH RESMI PARSER
- **Ganti latar**: \`latar: nama_latar\`
- **Musik latar / suasana**: \`musik: nama_suasana\` (contoh: \`musik: santai\`, \`musik: degdegan\`, \`musik: kaget\`, \`musik: marah\`, \`musik: lucu\`, \`musik: mati\`)
- **Cuaca / lampu sorot**: \`cuaca: hujan\`, \`cuaca: petir\`, \`cuaca: senja\`, \`cuaca: malam\`, \`cuaca: salju\`, \`cuaca: sorot\`, \`cuaca: cerah\`
- **Dialog**: \`Nama: "Kalimat"\` (contoh berekspresi: \`${sampleA} senang: "Halo!"\`)
- **Mendekat / Menjauh / Menghadap**:
  - \`${sampleA} mendekati ${sampleB}\`
  - \`${sampleA} menjauhi ${sampleB}\`
  - \`${sampleA} menghadap ${sampleB}\`
- **Posisi panggung**: \`${sampleA} ke kiri\`, \`${sampleA} ke kanan\`, \`${sampleA} ke tengah\`
- **Kendaraan** (arah masuk opsional: \`dari kiri\` atau \`dari kanan\`):
  - \`${sampleA} datang mengendarai sepeda motor dari kanan\`
  - \`${sampleA} turun dari sepeda motor\`
- **Duduk / Berdiri di perabot**:
  - \`${sampleA} duduk di kursi\`
  - \`${sampleA} berdiri dari kursi\`
- **Pegang / Bawa / Taruh properti**:
  - \`${sampleA} membawa banner demo "TEKS PENDEK"\`
  - \`${sampleA} memegang pedang\`
  - \`${sampleA} taruh pedang\`
- **Munculkan benda di panggung**:
  - \`munculkan api unggun\`
  - \`munculkan meja\`

# 7. KATA KUNCI GERAKAN & EKSPRESI RESMI
- **Gerakan**: ${MOVEMENT_PROMPT_LIST.join(', ')}
- **Ekspresi**: ${EXPRESSION_PROMPT_LIST.join(', ')}

# 8. CONTOH NASKAH YANG NYAMBUNG, CEPAT, & NENDANG (DITUTUP PUNCHLINE CALLBACK)
${exampleLines}

# 9. TUGASMU SEKARANG
- **Ide / Topik Cerita**: ${topicBlock}
- **Gaya Cerita**: ${toneMeta.label} — ${toneMeta.guide}
- **Latar Awal Wajib (Baris 1)**: ${openingBgKeyword ? `latar: ${openingBgKeyword}` : 'pilih 1 latar paling cocok dengan cerita'}
- **Batas Lokasi**: ${maxScenes === 1 ? '1 latar saja (fokus penuh, tidak pindah lokasi)' : `maksimal ${maxScenes} latar (pindah hanya bila ada alasan jelas di dialog)`}
- **Panjang Naskah**: sekitar ${targetLines} baris — pendek, padat, saling menyahut tanpa basa-basi, dan **berhenti tepat di puncak punchline**!
- **Cek Akhir Sebelum Mengirim**: (1) Apakah tiap dialog langsung membalas dialog sebelumnya? (2) Apakah tidak ada kalimat garing/template basi? (3) Apakah sifat tiap tokoh berbeda? (4) Apakah ending memakai callback/twist yang nendang?
- Langsung keluarkan naskah dalam satu blok teks polos sesuai aturan di atas tanpa penjelasan tambahan.`;
}
