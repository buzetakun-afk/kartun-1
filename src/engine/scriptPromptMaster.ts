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

export type PromptFormulaId =
  | 'auto'
  | 'ngeles'
  | 'horor_apes'
  | 'salah_paham'
  | 'transformasi'
  | 'pelit_modus';

export interface PromptFormulaMeta {
  id: PromptFormulaId;
  label: string;
  shortHint: string;
  setupRule: string;
  escalationRule: string;
  twistRule: string;
  anchorExamples: string;
}

export const PROMPT_FORMULAS: ReadonlyArray<PromptFormulaMeta> = [
  {
    id: 'auto',
    label: 'Otomatis (Sesuai Gaya)',
    shortHint: 'AI otomatis memilih formula komedi paling pas dengan topik & karakter.',
    setupRule: 'Langsung buka dengan 1 kejanggalan atau masalah nyata yang berpusat pada 1 benda/kejadian konkret.',
    escalationRule: 'Setiap kali dibahas atau disanggah, alasan/situasi naik 3 tingkat makin konyol tanpa pernah keluar dari benda/masalah yang sama.',
    twistRule: 'Tutup dengan callback telak yang membalik detail dari baris awal — dilarang lompat ke topik/twist baru.',
    anchorExamples: 'uang kembalian 2 ribu, sandal jepit putus sebelah, helm ketuker, chat salah kirim',
  },
  {
    id: 'ngeles',
    label: 'Ngeles Bertingkat (Tertangkap Basah)',
    shortHint: 'Ketahuan salah -> ngeles 3x makin konyol -> skakmat barang bukti.',
    setupRule: 'Baris 1–3: Tokoh A langsung memergoki kejanggalan konkret pada Tokoh B (tidak pakai basa-basi).',
    escalationRule: 'Tokoh B wajib ngeles 3 kali berturut-turut dengan alasan yang makin nekat, sementara Tokoh A makin tajam menyudutkan.',
    twistRule: 'Tokoh A membongkar 1 bukti fisik/detail kecil dari awal (atau Tokoh B keceplosan sendiri) tepat setelah `musik: mati`.',
    anchorExamples: 'lauk tinggal tulang, baju gosong bekas setrika, struk belanjaan, dompet cuma isi koin',
  },
  {
    id: 'horor_apes',
    label: 'Horor Apes / Hantu Kena Mental',
    shortHint: 'Hantu niat nakutin -> malah ribet masalah receh / kalah galak.',
    setupRule: 'Awali suasana malam/misteri agar terasa seram, lalu langsung munculkan gangguan receh pada si hantu atau reaksi manusia yang kelewat santai.',
    escalationRule: 'Hantu mencoba menakuti 2–3 kali dengan gaya khas (Pocong lompat, Kuntilanak melayang, Tuyul tengil), tapi selalu gagal karena masalah manusiawi/receh.',
    twistRule: 'Tutup dengan kenyataan paling memalukan soal si hantu (callback ke awal), sehingga hantunya sendiri yang malu/kabur/panik.',
    anchorExamples: 'tali pocong lepas, sandal ketinggalan satu, rambut kusut kena kipas, kuota habis pas mangkal',
  },
  {
    id: 'salah_paham',
    label: 'Salah Paham 2 Arah',
    shortHint: '2 tokoh ngobrol serius tentang 2 hal beda sampai klimaks nyambung konyol.',
    setupRule: 'Tokoh A bicara soal benda/urusan X memakai kata ambigu; Tokoh B langsung yakin yang dimaksud adalah hal Y yang jauh lebih gawat/memalukan.',
    escalationRule: 'Keduanya saling membalas dengan penuh percaya diri (TIDAK boleh langsung klarifikasi!) sehingga makin lama makin panas & masuk akal versi masing-masing.',
    twistRule: 'Saat `musik: mati`, satu kata spesifik membuka fakta sebenarnya — dan ternyata kesalahpahaman itu justru membongkar rahasia kecil lain!',
    anchorExamples: 'benda gede di kamar, "dia sudah lemas di dapur", utang lama, paket COD tanpa nama',
  },
  {
    id: 'transformasi',
    label: 'Transformasi Konyol (Berubah Wujud)',
    shortHint: 'Tokoh berubah jadi hantu/hewan/karakter lain, malah bikin tambah repot.',
    setupRule: 'Munculkan masalah sepele yang membuat 1 tokoh sok pamer atau terpaksa memakai perintah `berubah jadi [karakter lain]` di awal/tengah adegan.',
    escalationRule: 'Setelah wujud berubah, gerak-gerik dan nasibnya ikut kerepotan (misal jadi Pocong jadi harus melompat & susah ambil barang, atau jadi Kuntilanak malah dikira tetangga).',
    twistRule: 'Gunakan `berubah balik` / `kembali normal` (atau justru gagal balik) tepat sebagai punchline callback ke alasan perubahan di awal!',
    anchorExamples: 'mantra salah ucap, nyamar biar nggak ditagih, pamer ilmu kebal, kostum dadakan',
  },
  {
    id: 'pelit_modus',
    label: 'Si Pelit vs Si Modus',
    shortHint: 'Adu taktik receh di warung/jalanan demi tidak rugi seribu perak.',
    setupRule: 'Langsung buka dengan urusan bayar, pinjam, nawar, atau traktir yang bernilai receh tapi dianggap soal harga diri.',
    escalationRule: 'Satu tokoh pakai alasan super kreatif buat menghindar bayar/rugi; lawannya terus membalas dengan syarat atau jebakan balik yang makin licik.',
    twistRule: 'Tutup dengan skakmat di mana si paling perhitungan justru kena tagihan/kerugian lebih gede gara-gara triknya sendiri.',
    anchorExamples: 'bakso kurang 2 ribu, parkir mendadak, patungan kopi, numpang WiFi tetangga',
  },
];

export interface MasterPromptOptions {
  characters: CharacterAsset[];
  selectedCharacterIds?: string[];
  topic?: string;
  tone?: PromptToneId;
  formula?: PromptFormulaId;
  targetLines?: number;
  openingBackground?: Exclude<BackgroundPresetId, 'custom'> | 'auto';
  maxScenes?: 1 | 2 | 3;
}

const MOVEMENT_GROUPS: ReadonlyArray<{ label: string; usage: string; items: string[] }> = [
  {
    label: 'Reaksi Terpojok / Ngeles',
    usage: 'saat ketahuan, bingung, atau bohong',
    items: ['garuk kepala', 'mundur', 'tutup muka', 'gelisah kecil', 'angkat bahu', 'tangan di dagu'],
  },
  {
    label: 'Reaksi Syok / Skakmat',
    usage: 'saat punchline kena atau panik (pakai secukupnya)',
    items: ['refleks kaget', 'terjatuh', 'pingsan', 'lari panik', 'ngacir', 'kabur', 'gemetar', 'terpeleset'],
  },
  {
    label: 'Reaksi Nuduh / Sok Keren / Kesal',
    usage: 'saat menyanggah atau menyudutkan lawan',
    items: ['menunjuk', 'tangan pinggang', 'condong mendekat', 'hentak kaki', 'menggeleng', 'pamer otot'],
  },
  {
    label: 'Gerak Alami & Mendengar',
    usage: 'untuk transisi posisi atau respon tenang',
    items: ['berjalan', 'berlari', 'melambai', 'duduk', 'mengangguk', 'mendengarkan', 'menjelaskan', 'pegang perut', 'goyang santai', 'diam', 'berhenti'],
  },
  {
    label: 'Aksi Khas Hantu / Mengintip',
    usage: 'Pocong wajib lompat, Kuntilanak melayang halus',
    items: ['melompat', 'melayang', 'mengendap-endap', 'mengintip', 'teriak ke atas'],
  },
];

const SITUATIONAL_MOVEMENTS = [
  'menari',
  'joget dangdut',
  'goyang pinggul',
  'tepuk tangan',
  'bersorak',
  'membungkuk',
  'tidur',
  'jongkok',
  'bersila',
  'merangkak',
  'rebahan',
  'mati',
  'terbang',
  'berenang',
  'salto',
  'berguling',
  'sujud',
  'bertapa',
  'hormat',
  'kuda-kuda',
  'mendayung',
  'dorong',
  'tarik',
  'angkat tangan',
  'duduk sedih',
  'menguap',
  'makan',
  'main hp',
  'kejar-kejaran',
  'naik motor',
  'membawa barang',
  'memukul',
  'menendang',
  'berkelahi',
];

const BG_PROMPT_INFO: Record<string, { keyword: string; cue: string }> = {
  depan_rumah: { keyword: 'depan rumah', cue: 'luar ruangan, siang/malam, panoramik' },
  dalam_rumah: { keyword: 'dalam rumah', cue: 'dalam ruangan, ruang keluarga umum' },
  ruang_tamu: { keyword: 'ruang tamu', cue: 'dalam ruangan, cocok ngobrol tamu/keluarga' },
  room: { keyword: 'kamar tidur', cue: 'dalam ruangan, privat/santai/kaget' },
  dapur: { keyword: 'dapur', cue: 'dalam ruangan, cocok adegan masak/makan' },
  kantor: { keyword: 'ruang kerja', cue: 'dalam ruangan, cocok bos/pegawai/rapat' },
  pinggir_jalan: { keyword: 'pinggir jalan', cue: 'luar ruangan, panoramik (motor/kejaran)' },
  pasar: { keyword: 'pasar', cue: 'luar ruangan, ramai, tawar-menawar' },
  warung: { keyword: 'warung', cue: 'luar ruangan/semi, nongkrong & jajan' },
  halaman_sekolah: { keyword: 'halaman sekolah', cue: 'luar ruangan, siswa/guru/upacara' },
  kelas: { keyword: 'kelas sekolah', cue: 'dalam ruangan, guru & murid' },
  taman_kota: { keyword: 'taman kota', cue: 'luar ruangan, panoramik, bangku & santai' },
  sawah: { keyword: 'sawah', cue: 'luar ruangan, suasana desa panoramik' },
  pantai: { keyword: 'pantai', cue: 'luar ruangan, liburan/panas/perahu' },
  hutan: { keyword: 'hutan tropis', cue: 'luar ruangan, petualangan/misteri/nyasar' },
  gunung: { keyword: 'puncak gunung', cue: 'luar ruangan, kemah/pemandangan' },
  sungai: { keyword: 'sungai', cue: 'luar ruangan, jembatan & perahu' },
  kuburan: { keyword: 'kuburan', cue: 'luar ruangan malam, horor lucu/hantu' },
  masjid: { keyword: 'masjid', cue: 'luar ruangan, halaman religi/warga' },
  kafe: { keyword: 'kafe', cue: 'dalam ruangan, nongkrong kopi/warkop' },
  angkringan: { keyword: 'angkringan malam', cue: 'luar ruangan malam, santai/ronda' },
  rumah_sakit: { keyword: 'rumah sakit', cue: 'dalam ruangan, dokter/perawat/pasien' },
  kantor_polisi: { keyword: 'kantor polisi', cue: 'dalam ruangan, interogasi/sidang lucu' },
  stasiun: { keyword: 'stasiun', cue: 'luar ruangan, terminal/keberangkatan' },
  mall: { keyword: 'mall', cue: 'dalam ruangan, belanja/diskon' },
  perpustakaan: { keyword: 'perpustakaan', cue: 'dalam ruangan, tenang/dilarang berisik' },
  lapangan: { keyword: 'lapangan bola', cue: 'luar ruangan luas, olahraga/lomba' },
  bioskop: { keyword: 'bioskop', cue: 'dalam ruangan gelap, nonton/kaget' },
  bengkel: { keyword: 'bengkel', cue: 'semi luar, motor mogok/tukang' },
  kelir: { keyword: 'kelir wayang', cue: 'panggung klasik wayang kulit' },
  night: { keyword: 'malam', cue: 'latar malam polos berbintang' },
  sky: { keyword: 'langit siang', cue: 'latar langit siang terbuka (adegan terbang)' },
  polos: { keyword: 'polos', cue: 'latar bersih netral (fokus ekspresi/transisi)' },
  studio: { keyword: 'studio gelap', cue: 'latar gelap dramatis/stand-up/sorot' },
};

const WEATHER_PROMPT_GUIDE: ReadonlyArray<{ cmd: string; desc: string }> = [
  { cmd: 'cuaca: cerah', desc: 'siang normal terang' },
  { cmd: 'cuaca: senja', desc: 'sore hangat jingga dramatis' },
  { cmd: 'cuaca: malam', desc: 'suasana gelap malam/ronda/horor' },
  { cmd: 'cuaca: hujan', desc: 'hujan turun (cocok adegan payung/galau)' },
  { cmd: 'cuaca: petir', desc: 'kilat & guntur (cocok kaget/hantu/berubah wujud)' },
  { cmd: 'cuaca: salju', desc: 'salju turun konyol/dingin' },
  { cmd: 'cuaca: sorot', desc: 'lampu sorot dramatis ke pembicara (cocok pengakuan/skakmat!)' },
];

const SHOT_PROMPT_GUIDE: ReadonlyArray<{ cmd: string; desc: string }> = [
  { cmd: 'shot: wide', desc: 'melihat seluruh panggung & banyak karakter' },
  { cmd: 'shot: medium', desc: 'jarak sedang untuk dialog 2 orang' },
  { cmd: 'shot: closeup', desc: 'zoom dekat ekspresi wajah saat kaget/punchline' },
  { cmd: 'shot: atas', desc: 'sudut pandang dari atas (bird-eye / overhead)' },
  { cmd: 'shot: auto', desc: 'kamera kembali otomatis mengikuti pembicara & gerak' },
];

const EXPRESSION_PROMPT_GUIDE: ReadonlyArray<{ id: string; cue: string }> = [
  { id: 'normal', cue: 'wajah netral biasa' },
  { id: 'senang', cue: 'mata berbinar & senyum lebar' },
  { id: 'tersenyum', cue: 'ramah/santai' },
  { id: 'tertawa', cue: 'ngakak/ledek' },
  { id: 'bangga', cue: 'songong/percaya diri' },
  { id: 'marah', cue: 'alis menukik/ngegas' },
  { id: 'sedih', cue: 'murung/kecewa' },
  { id: 'menangis', cue: 'mewek/lebay' },
  { id: 'terkejut', cue: 'melotot kaget' },
  { id: 'takut', cue: 'cemas/ciut' },
  { id: 'bingung', cue: 'heran/gagal paham' },
  { id: 'berpikir', cue: 'curiga/mikir keras' },
  { id: 'malu', cue: 'tersipu/kepergok' },
  { id: 'jijik', cue: 'ilfeel/ngeri' },
  { id: 'kesakitan', cue: 'aduh/pegel/kram' },
  { id: 'mengantuk', cue: 'nguap/lelah' },
  { id: 'jatuh cinta', cue: 'bucin/gombal' },
  { id: 'kedip sebelah', cue: 'menggoda/kode' },
  { id: 'berkedip', cue: 'refleks diam sesaat' },
];

function getCharacterRoleHint(shortName: string): string {
  const n = shortName.toLowerCase();
  if (n.includes('pocong')) return 'alias: Pocong / Poci | wujud: terbungkus kain kafan putih tanpa kaki, jalan melompat-lompat | sifat: sok seram tapi ribet sendiri soal tali kepala lepas, polos & dramatis';
  if (n.includes('kuntilanak')) return 'alias: Kuntilanak / Kunti / Mbak Kunti | wujud: gaun putih panjang menutupi kaki, rambut panjang, melayang halus | sifat: sok misterius & ketawa seram, tapi gampang baper soal rambut kusut & lembur';
  if (n.includes('tuyul')) return 'alias: Tuyul | wujud: pendek seperti anak kecil (bocil) | sifat: tengil, ceplas-ceplos, licik kecil tapi gampang keceplosan soal duit receh';
  if (n.includes('polisi')) return 'alias: Polisi | wujud: seragam polisi | sifat: tegas & super serius (straight man), bikin lucu karena menanggapi hal konyol pakai prosedur resmi';
  if (n.includes('tentara')) return 'alias: TNI | wujud: loreng militer | sifat: disiplin kaku, gaya komando untuk masalah sepele';
  if (n.includes('pemadam')) return 'alias: Damkar | wujud: helm & jaket pemadam | sifat: sigap berlebihan, semua masalah dianggap darurat kebakaran';
  if (n.includes('satpam')) return 'alias: Satpam | wujud: seragam satpam | sifat: sok waspada, curiga hal receh, tapi gampang panik';
  if (n.includes('hakim')) return 'alias: Hakim | wujud: jubah sidang | sifat: super resmi & formal, memvonis urusan remeh seperti sidang besar';
  if (n.includes('dokter')) return 'alias: Dokter | wujud: jas putih medis | sifat: tenang & datar, tapi diagnosisnya bikin kaget & nyeletuk logis';
  if (n.includes('perawat')) return 'alias: Perawat | wujud: seragam perawat perempuan | sifat: ramah tapi tegas soal aturan, obat & jadwal';
  if (n.includes('guru')) return 'alias: Guru | wujud: seragam guru perempuan | sifat: teliti, suka ngetes & nyindir halus kayak di kelas';
  if (n.includes('ikan')) return 'alias: Ikan Koki | wujud: ikan hias oranye (hewan) | sifat: pelupa, panikan lucu, suka kaget sendiri';
  if (n.includes('koki')) return 'tulis tepat: Koki | wujud: topi & apron koki | sifat: perfeksionis soal rasa, gampang emosi kalau makanan diacak-acak';
  if (n.includes('proyek')) return 'alias: Proyek / Tukang | wujud: helm proyek & rompi | sifat: ceplas-ceplos, praktis, komen asal tapi ada benarnya';
  if (n.includes('ojol')) return 'alias: Ojol | wujud: jaket hijau ojol | sifat: buru-buru kejar rating bintang 5, bahasa jalanan akrab';
  if (n.includes('petani')) return 'alias: Petani | wujud: caping & baju sawah | sifat: kalem, logis sederhana, nyeletuk santai';
  if (n.includes('pedagang')) return 'alias: Pedagang | wujud: baju pasar/warung | sifat: jago nawar, perhitungan banget, takut rugi seribu perak';
  if (n.includes('anak sd')) return 'alias: Anak SD / Murid | wujud: seragam merah-putih | sifat: polos, kepo, pertanyaan tajam bikin orang dewasa mati kutu';
  if (n.includes('nenek')) return 'alias: Nenek | wujud: lansia perempuan | sifat: santai, rada nyelekit, pengalaman hidupnya bikin kicep';
  if (n.includes('darma')) return 'wujud: bapak-bapak rapi | sifat: bijak di luar tapi kadang ikut ngeles & pelit tipis';
  if (n.includes('budi')) return 'wujud: pria kasual | sifat: percaya diri berlebihan, banyak alasan ngeles, biang masalah';
  if (n.includes('sari')) return 'wujud: perempuan rambut natural | sifat: cepat sadar kejanggalan, logis, tukang skakmat & sarkas halus';
  if (n.includes('raka')) return 'wujud: pria muda rapi | sifat: sok keren & kalem, tapi jaim kalau ketahuan salah';
  if (n.includes('dewi')) return 'wujud: perempuan modis | sifat: anggun di luar, pedas & menohok kalau sudah kesal';
  if (n.includes('sunny')) return 'wujud: tokoh utama ceria | sifat: polos, antusias, kadang salah tangkap';
  if (n.includes('kucing')) return 'alias: Kucing / Meong | wujud: kucing oranye (hewan) | sifat: cuek, songong, cuma peduli makan & tidur';
  if (n.includes('sapi')) return 'wujud: sapi (hewan) | sifat: lambat tapi nyeletuk polos & nggak nyangka';
  if (n.includes('burung')) return 'wujud: burung kecil (hewan) | sifat: heboh, bawel, suka gosip cepat';
  if (n.includes('ibu komplek')) return 'alias: Ibu Komplek / Bu Komplek | wujud: ibu-ibu pakai rol rambut | sifat: heboh gosip warga, kritis soal harga sayur & tetangga';
  if (n.includes('berkerudung')) return 'alias: Ibu Berkerudung / Hijab | wujud: perempuan berhijab | sifat: ramah, sabar, suka menasihati halus tapi ikut kaget';
  if (n.includes('bapak sarung')) return 'alias: Bapak Sarung / Pak Sarung | wujud: pakai sarung & kaos dalam | sifat: santai banget, hobi ngopi & komen bijak receh';
  if (n.includes('biduan')) return 'alias: Biduan / Biduan Dangdut | wujud: gaun panggung dangdut glamor | sifat: ceria, percaya diri, suka nyanyi/goyang dikit & manja lucu';
  if (n.includes('bang kekar')) return 'alias: Bang Kekar | wujud: pria berotot besar | sifat: badan sangar tapi hati lembut & gampang kagetan';
  if (n.includes('gaul')) return 'alias: Anak Muda Gaul / Anak Gaul | wujud: gaya santai kekinian | sifat: sok keren, bahasa santai, banyak gaya';
  if (n.includes('emak daster')) return 'alias: Emak Daster / Emak | wujud: emak-emak berdaster | sifat: tegas galak-sayang, jago tawar-menawar & ngomel lucu';
  if (n.includes('hansip')) return 'alias: Pak Hansip / Hansip | wujud: seragam ronda hijau | sifat: semangat jaga malam, sok tegas & suka curiga';
  if (n.includes('pengamen')) return 'alias: Pengamen | wujud: kasual jalanan | sifat: santai, humoris, suka nyelipin pantun/lagu pendek';
  if (n.includes('juragan')) return 'alias: Juragan / Bos | wujud: pakaian bos kaya | sifat: sok penting & pamer, tapi gampang pelit lucu';
  if (n.includes('mbak jamu')) return 'alias: Mbak Jamu / Jamu | wujud: kebaya/baju penjual jamu | sifat: ramah, logat halus ceria, semua masalah solusinya jamu';
  if (n.includes('kakek kopi')) return 'alias: Kakek Kopi / Kakek | wujud: kakek santai ngopi | sifat: kalem, lambat tapi celetukannya dalam & bikin ngakak';
  if (n.includes('pak rt')) return 'alias: Pak RT / RT | wujud: kemeja resmi & peci | sifat: sok resmi urusan warga, bawa buku catatan iuran, bijak tapi ribet';
  if (n.includes('tukang parkir')) return 'alias: Tukang Parkir / Jukir | wujud: rompi parkir | sifat: muncul tiba-tiba pas motor mau keluar, santai tapi jeli';
  if (n.includes('debt collector')) return 'alias: Debt Collector / DC | wujud: kekar sangar | sifat: suara berat & awalnya serem, tapi gampang luluh / konyol';
  if (n.includes('kiyai')) return 'alias: Kiyai / Pak Kiyai | wujud: baju koko & peci | sifat: tenang, santun, penuh hikmah dan menyejukkan suasana';
  if (n.includes('tukang bakso')) return 'alias: Tukang Bakso / Abang Bakso | wujud: kaos/apron abang bakso | sifat: ramah, humoris, suka nyeletuk sambil nawarin bakso';
  return '';
}

export function resolveEffectiveFormula(
  formula: PromptFormulaId,
  tone: PromptToneId,
  hasGhostCast: boolean,
  topic: string
): Exclude<PromptFormulaId, 'auto'> {
  if (formula !== 'auto') return formula;
  const lower = topic.toLowerCase();
  if (/berubah|jadi\s+(pocong|kunti|tuyul|hantu|kucing|sapi|ayam)|transform|wujud|mantra|nyamar/.test(lower)) {
    return 'transformasi';
  }
  if (tone === 'horor_lucu' || (tone === 'lucu' && (hasGhostCast || /pocong|kunti|tuyul|hantu|setan|kuburan|malam/.test(lower)))) {
    return 'horor_apes';
  }
  if (/salah paham|dikira|nyangka|ambigu|ketuker/.test(lower)) {
    return 'salah_paham';
  }
  if (/utang|hutang|pelit|bayar|traktir|nawar|parkir|patungan|bakso|kembalian|diskon/.test(lower)) {
    return 'pelit_modus';
  }
  return 'ngeles';
}

export function buildMasterScriptPrompt(options: MasterPromptOptions): string {
  const {
    characters,
    selectedCharacterIds,
    topic = '',
    tone = 'lucu',
    formula = 'auto',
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

  const hasExplicitGhostCast =
    hasExplicitSelection &&
    safeChars.some((c) => /pocong|kuntilanak|tuyul|hantu/i.test(c.name));
  const effectiveFormulaId = resolveEffectiveFormula(
    formula,
    tone,
    hasExplicitGhostCast,
    topic
  );
  const formulaMeta = PROMPT_FORMULAS.find((f) => f.id === effectiveFormulaId) ?? PROMPT_FORMULAS[1];
  const isHorrorComedy = effectiveFormulaId === 'horor_apes' || tone === 'horor_lucu';

  const charLines = safeChars.map((c) => {
    const shortName = getShortCharacterName(c.name);
    const hint = getCharacterRoleHint(shortName);
    return `- ${shortName}${hint ? ` (${hint})` : ''}`;
  });

  const bgCategoryLabels: ReadonlyArray<{ id: 'rumah' | 'kota' | 'alam' | 'klasik'; label: string }> = [
    { id: 'rumah', label: 'Rumah & Interior' },
    { id: 'kota', label: 'Jalan & Kota' },
    { id: 'alam', label: 'Alam & Luar Ruangan' },
    { id: 'klasik', label: 'Klasik & Panggung' },
  ];
  const bgLines = bgCategoryLabels
    .map((cat) => {
      const items = BACKGROUND_PRESETS.filter((bg) => bg.category === cat.id).map((bg) => {
        const info = BG_PROMPT_INFO[bg.id];
        const kw = info?.keyword ?? bg.label.toLowerCase();
        const cue = info?.cue ? ` — ${info.cue}` : '';
        return `  - \`latar: ${kw}\` (${bg.label}${cue})`;
      });
      return `**${cat.label}**:\n${items.join('\n')}`;
    })
    .join('\n');

  const musicLines = MOOD_MUSIC_LIST.map(
    (m) => `- \`musik: ${m.id}\` (${m.label} — ${m.desc})`
  );

  const weatherLines = WEATHER_PROMPT_GUIDE.map((w) => `- \`${w.cmd}\` — ${w.desc}`);
  const shotLines = SHOT_PROMPT_GUIDE.map((s) => `- \`${s.cmd}\` — ${s.desc}`);
  const expressionGuideText = EXPRESSION_PROMPT_GUIDE.map((e) => `\`${e.id}\` (${e.cue})`).join(', ');

  const formatPropEntry = (p: (typeof BUILTIN_PROPS)[number]) => {
    const modeNote =
      p.defaultMode === 'ride'
        ? 'dinaiki'
        : p.defaultMode === 'sit'
        ? 'diduduki / munculkan'
        : p.defaultMode === 'hold'
        ? p.supportsText
          ? 'dipegang, bisa teks "..."'
          : 'dipegang'
        : 'hanya munculkan di panggung';
    return `${p.label.toLowerCase()} (${modeNote})`;
  };

  const vehicles = BUILTIN_PROPS.filter((p) => p.category === 'kendaraan')
    .map(formatPropEntry)
    .join(', ');
  const heldItems = BUILTIN_PROPS.filter((p) => p.category === 'pegangan')
    .map(formatPropEntry)
    .join(', ');
  const furniture = BUILTIN_PROPS.filter((p) => p.category === 'perabot')
    .map(formatPropEntry)
    .join(', ');
  const scenery = BUILTIN_PROPS.filter((p) => p.category === 'benda')
    .map(formatPropEntry)
    .join(', ');

  const sampleA = getShortCharacterName(safeChars[0]?.name ?? 'Budi');
  const sampleB = getShortCharacterName(safeChars[1]?.name ?? safeChars[0]?.name ?? 'Sari');
  const ghostCandidate =
    safeChars.find((c) => /kuntilanak|pocong|tuyul/i.test(c.name)) ??
    characters.find((c) => /kuntilanak|pocong|tuyul/i.test(c.name));
  const sampleTransformTarget = ghostCandidate
    ? getShortCharacterName(ghostCandidate.name)
    : sampleB;
  const canDemoTransform =
    sampleTransformTarget.toLowerCase() !== sampleA.toLowerCase();

  const topicBlock = topic.trim()
    ? topic.trim()
    : '[ISI IDE / TOPIK CERITA DI SINI]';

  const openingBgKeyword =
    openingBackground !== 'auto'
      ? BG_PROMPT_INFO[openingBackground]?.keyword ?? openingBackground.replace(/_/g, ' ')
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

  let exampleLines: string;
  if (effectiveFormulaId === 'transformasi' && canDemoTransform) {
    exampleLines = maxScenes >= 2
      ? `latar: ${openingBgKeyword ?? 'warung'}
cuaca: malam
musik: misteri
${sampleA} tangan pinggang
${sampleA} bangga: "Nggak percaya? Aku punya ilmu kebal rasa malu!"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Buktinya mana, dari tadi cuma gaya doang."
${sampleA} berubah jadi ${sampleTransformTarget}
musik: kaget
${sampleB} refleks kaget: "LAH?! Kok wujudmu jadi serem gini?!"
${sampleA} senang: "Biar tukang tagih utang nggak berani mendekat!"
${sampleB} menunjuk: "Yaudah, ayo ke depan rumah ambil sendalmu dulu."
latar: depan rumah
musik: lucu
${sampleA} melompat
${sampleA} kesakitan: "Duh, susah banget gerak pakai wujud ginian!"
musik: mati
cuaca: sorot
${sampleB} berpikir: "Masalahnya... tukang tagihnya udah nunggu sambil bawa sapu!"
${sampleA} berubah balik
musik: kaget
${sampleA} lari panik: "BATAL! Mending dicicil daripada digebuk!"`
      : `latar: ${openingBgKeyword ?? 'depan rumah'}
cuaca: malam
musik: misteri
${sampleA} garuk kepala
${sampleA} takut: "Gawat, sebentar lagi tukang utang lewat sini!"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Terus kamu mau ngumpet di balik pot?"
${sampleA} berubah jadi ${sampleTransformTarget}
musik: kaget
${sampleB} refleks kaget: "WADUH! Kok kamu malah ganti wujud?!"
${sampleA} bangga: "Aman! Mana mungkin dia berani nagih ke makhluk halus!"
${sampleB} menggeleng: "Tapi namamu masih kebaca di kantong belakang."
${sampleA} malu: "Biarin, yang penting ekspresinya dulu serem!"
musik: mati
cuaca: sorot
${sampleB} menunjuk: "Eh, barusan dia bilang mau setorin hantu baru ke Pak RT!"
${sampleA} berubah balik
musik: kaget
${sampleA} lari panik: "BATAL! Wujud asli lebih aman buat kabur!"`;
  } else if (effectiveFormulaId === 'horor_apes') {
    exampleLines = maxScenes >= 2
      ? `latar: ${openingBgKeyword ?? 'kuburan'}
cuaca: malam
musik: misteri
${sampleA} mengendap-endap
${sampleA} takut: "Duh, kok aku yang nakutin malah merinding sendiri?"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Ngapain kamu sembunyi di belakang nisan?"
${sampleA} malu: "Tali kepalaku lepas, nggak serem kalau kayak kelinci."
musik: kaget
${sampleA} terkejut: "Bantuin iketin dulu bentar sebelum ada warga lewat!"
${sampleB} tertawa: "Yaudah, ayo ke warung depan pinjem karet."
latar: warung
cuaca: cerah
musik: lucu
${sampleB} menunjuk
${sampleB} bangga: "Tuh karetnya, buruan pasang biar balik serem."
${sampleA} senang: "Mantap! Sekarang wibawaku utuh lagi!"
musik: mati
cuaca: sorot
${sampleB} berpikir: "Cuma... itu tadi bukan karet gelang, itu tali jemuran."
musik: kaget
${sampleA} lari panik: "PANTESAN DARI TADI WANGI PEWANGI!"`
      : `latar: ${openingBgKeyword ?? 'kuburan'}
cuaca: malam
musik: misteri
${sampleA} mengendap-endap
${sampleA} bangga: "Malam ini wajib nakutin orang biar nggak dikatain pensiun!"
${sampleB} mendekati ${sampleA}
${sampleB} bingung: "Lah, dari jam tujuh nunggu siapa di situ?"
${sampleA} marah: "Ya nunggu manusia lewat lah, masa nunggu kurir!"
musik: degdegan
${sampleB} berpikir: "Warga sini udah pindah ke grup WhatsApp, sepi."
musik: mati
cuaca: sorot
${sampleA} refleks kaget: "Ha? Dua jam dandan buat ditonton nyamuk?"
${sampleB} tertawa: "Balik aja, besok coba jam pulang kerja."
${sampleA} kesakitan: "Nggak bisa, betisku kram gara-gara latihan lompat!"
${sampleB} angkat bahu: "Biar kufoto dulu deh buat kenang-kenangan."
musik: kaget
${sampleA} marah: "JANGAN! Kelihatan sandal jepitku cuma sebelah!"`;
  } else if (effectiveFormulaId === 'salah_paham') {
    exampleLines = `latar: ${exampleOpeningBg}
musik: santai
${sampleA} gelisah kecil
${sampleA} takut: "Gawat, tadi di belakang dia udah lemas nggak gerak!"
${sampleB} mendekati ${sampleA}
${sampleB} terkejut: "HAH?! Kamu apain orang sampai begitu?!"
${sampleA} marah: "Bukan diapa-apain, aku cuma kepencet tombol terlalu lama!"
${sampleB} mundur
${sampleB} takut: "Astaga! Kamu pakai alat apaan? Jangan bawa aku!"
${sampleA} bingung: "Alat apaan sih? Ini kan cuma butuh dijemur sebentar!"
${sampleB} refleks kaget: "JEMUR?! Biar nggak ketahuan tetangga?!"
musik: mati
cuaca: sorot
${sampleA} menunjuk: "Ya ampun... aku ngomongin ikan cupangku yang ketiduran!"
musik: kaget
${sampleB} tutup muka: "OH! Aku kira... eh, yaudah jangan bilang siapa-siapa!"`;
  } else if (effectiveFormulaId === 'pelit_modus') {
    exampleLines = `latar: ${exampleOpeningBg}
musik: santai
${sampleA} garuk kepala
${sampleA} bingung: "Kok dompetku tinggal struk parkir doang ya?"
${sampleB} mendekati ${sampleA}
${sampleB} bangga: "Tenang, bakso tadi udah beres aku yang urus."
${sampleA} senang: "Serius?! Tumben banget nggak hitung-hitungan!"
${sampleB} malu: "Iya, tapi tadi aku bayarnya pakai nama kamu."
musik: kaget
${sampleA} refleks kaget: "LAH?! Kamu ngutang atas namaku?!"
${sampleB} angkat bahu: "Biar kamu ada semangat kerja lembur bulan ini!"
${sampleA} tangan pinggang: "Aduh, pantesan abangnya kasih senyum mencurigakan!"
musik: mati
cuaca: sorot
${sampleB} berpikir: "Tenang, biar aman... ku-pinjemin duitku deh, bunga tipis."
musik: kaget
${sampleA} menunjuk: "ITU DOMPETKU YANG TADI JATUH, BALIKIN!"`;
  } else {
    exampleLines = maxScenes >= 2
      ? `latar: ${exampleOpeningBg}
musik: santai
${sampleA} garuk kepala
${sampleA} bingung: "Kok bau gosong ya? Kamu masak apaan?"
${sampleB} mendekati ${sampleA}
${sampleB} bangga: "Telur dadar spesial resep rahasia!"
${sampleA} berpikir: "Rahasianya apaan, asapnya kayak konser dangdut?"
musik: degdegan
${sampleB} malu: "Cuma kutinggal bentar buat balas satu chat."
${sampleA} marah: "Bentar itu lima menit, bukan setengah jam!"
${sampleA} menunjuk: "Ayo ke warung depan, kamu wajib gantiin makan!"
latar: warung
musik: lucu
${sampleB} berjalan
${sampleB} angkat bahu: "Ngapain beli? Pinggirnya masih bisa dimakan kok."
musik: mati
cuaca: sorot
${sampleA} menggeleng: "Itu bukan gosong lagi, udah bisa buat nulis papan!"
musik: kaget
${sampleB} terkejut: "Serius? Pantesan tadi wajannya nggak mau lepas!"`
      : `latar: ${exampleOpeningBg}
musik: santai
${sampleA} duduk di kursi
${sampleA} garuk kepala
${sampleA} bingung: "Kok bau gosong ya? Kamu masak apaan?"
${sampleB} mendekati ${sampleA}
${sampleB} bangga: "Telur dadar spesial resep rahasia!"
${sampleA} berpikir: "Rahasianya apaan, asapnya kayak konser?"
musik: degdegan
${sampleB} malu: "Niatnya cuma kutinggal bentar buat balas chat."
${sampleA} marah: "Bentar itu lima menit, bukan setengah jam!"
${sampleB} angkat bahu: "Bagian pinggirnya masih aman kok, nggak item semua."
musik: mati
cuaca: sorot
${sampleA} menunjuk
${sampleA} jijik: "Ini bukan gosong lagi, udah bisa buat nulis papan!"
musik: kaget
${sampleB} terkejut: "Eh, beneran bisa nulis?!"
${sampleA} menggeleng: "Buang! Terus kamu tanggung jawab pesenin makan."
${sampleB} tertawa: "Siap! Pesan di tempat kemarin ya?"
${sampleA} marah: "JANGAN! Kemarin yang masak juga kamu!"`;
  }

  const movementGroupLines = MOVEMENT_GROUPS.map(
    (g) => `- **${g.label}** (${g.usage}): ${g.items.join(', ')}`
  ).join('\n');

  const beatStart = Math.max(3, Math.round(targetLines * 0.18));
  const beatMid = Math.max(beatStart + 4, Math.round(targetLines * 0.72));

  return `Kamu adalah penulis skenario komedi pendek (gaya sketsa TikTok/Shorts Indonesia) untuk **Personal 2D/2.5D Puppet Studio**.
Tujuan UTAMA: tulis **1 cerita yang UTUH, NYAMBUNG 100%, TAJAM, dan BENERAN LUCU** — bukan dialog datar, bukan twist nyasar, bukan gerakan random.

# 0. RENCANAKAN DALAM PIKIRAN DULU (JANGAN DITULIS KE OUTPUT!)
Sebelum mulai menulis baris ke-1, kunci 4 hal ini:
1. **1 Benda / Masalah Jangkar (WAJIB!)**: pilih SATU objek atau kejadian konkret (misal: ${formulaMeta.anchorExamples}). Seluruh dialog dari baris 1 sampai terakhir WAJIB berputar di benda/masalah ini — **DILARANG ganti topik atau memunculkan twist fiksi/random** (alien, mimpi, agen rahasia, portal)!
2. **Formula Plot Terpilih**: **${formulaMeta.label}**
   - Pembukaan: ${formulaMeta.setupRule}
   - Eskalasi: ${formulaMeta.escalationRule}
   - Twist / Punchline Akhir: ${formulaMeta.twistRule}
3. **Sifat Kontras**: pasangkan tokoh serius/logis/kritis vs tokoh ngeles/polos/panikan biar gesekan dialog langsung hidup sejak baris pertama.
4. **Rasio Gerakan**: pilih gerakan HANYA sebagai tanda baca emosi (maksimal 1 aksi fisik tiap 2–3 baris dialog) — **jangan asal menaruh gerakan akrobatik yang tidak nyambung dengan kalimat!**

# 1. ATURAN ANTI-GARING, PANTANG SETUJU, & DIALOG NYAMBUNG (WAJIB!)
${sceneLimitRule}
${castLimitRule}
- **HUKUM "1 BENDA JANGKAR" (ANTI-TWIST NYASAR)**: benda/masalah di baris 1–${beatStart} WAJIB di-*callback* jadi punchline di baris terakhir. Jika masalah awal soal bakso/utang/sandal, akhir cerita HARUS tetap membongkar hal itu.
- **HUKUM "PANTANG SETUJU" (KONFLIK AKTIF)**: setiap kali A bicara, B **dilarang langsung manut atau setuju polos**. B WAJIB curiga, menyanggah, ngeles, menuduh balik, atau salah tangkap terhadap inti kalimat A sebelumnya!
  - SALAH (garing & gak nyambung): A: "Dompetku hilang!" → B: "Hari ini panas banget ya."
  - BENAR (nyambung & naik): A: "Dompetku hilang!" → B: "Tenang, udah kuamanin." → A: "Bagus! Balikin." → B: "Maksudku udah kuamanin buat bayar parkir."
- **IKUTI 4 BABAK KETAT**:
  1. **Hook Langsung (baris 1–${beatStart})**: langsung masuk ke kejanggalan/benda jangkar.
  2. **Salah Paham / Tuduhan**: satu tokoh langsung terpojok.
  3. **Eskalasi 3 Tingkat (sampai baris ~${beatMid})**: 3x ngeles / eskalasi yang makin konyol namun masih logis dalam dunia cerita.
  4. **Skakmat Callback & Berhenti Tegas**: pakai \`musik: mati\` **1 baris sebelum** punchline! Setelah punchline kena, **LANGSUNG STOP** — jangan tambah obrolan penutup.
- **BLACKLIST KALIMAT GARING (HARAM DIPAKAI!)**:
  - HARAM basa-basi pembuka: *"Halo, lagi ngapain?"*, *"Eh kamu udah datang"*, *"Wah cuacanya cerah ya"*.
  - HARAM respon kosong: *"Oh gitu ya"*, *"Iya bener banget"*, *"Haha lucu sekali"*, *"Yaudah deh"*.
  - HARAM ending klise/ceramah: *"Besok kamu traktir ya"*, *"Yang penting kita tetap berteman"*, *"Ayo jajan bareng"*, *"Ternyata cuma salah paham haha"*, atau pesan moral.
  - HARAM bahasa makalah/terjemahan: *"oleh karena itu"*, *"dengan demikian"*, *"saya merasa bahwa"*, *"hal itu membuatku sangat terkejut"*.
- **GAYA LISAN ASLI INDONESIA**: dialog spontan, tajam, campur celetukan pendek 3–8 kata (*"Hah?"*, *"Lah, kok?"*, *"Mata lu soak?"*, *"Pantesan!"*, *"Bukan gitu..."*). Setiap tokoh wajib punya gaya bicara berbeda — jangan terdengar seperti satu penulis.
- **TIMING AUDIO & VISUAL**:
  - \`musik: mati\` tepat 1 baris sebelum pengakuan / skakmat!
  - \`cuaca: sorot\` saat pengakuan konyol atau tuduhan telak; \`musik: kaget\` / \`cuaca: petir\` tepat pas keceplosan atau berubah wujud!
  - Sisipkan **3–5 baris \`musik: ...\`** sepanjang cerita.
- **DISIPLIN GERAKAN (ANTI-RANDOM)**:
  - Pilih gerakan **relevan** dengan emosi baris itu (lihat kelompok reaksi di Bagian 7).
  - Jangan memasukkan \`salto\`, \`sujud\`, \`menari\`, \`berenang\`, \`berkelahi\`, \`bertapa\` kecuali topik cerita memang secara eksplisit memintanya!
  - Gerakan hantu otomatis punya ciri khas: **Pocong melompat (tanpa kaki)**, **Kuntilanak melayang halus**, **Tuyul berukuran pendek seperti anak kecil**.
- **FITUR PERUBAHAN WUJUD (OPSIONAL / WAJIB DI FORMULA TRANSFORMASI)**:
  - Format: \`NamaA berubah jadi NamaB\` (contoh: \`Biduan berubah jadi Kuntilanak\`, \`Budi berubah jadi Pocong\`)
  - Balik normal: \`NamaA berubah balik\` atau \`NamaA kembali normal\`
  - Efek visual & suara berubah otomatis menyesuaikan target (hantu = kabut & petir, hewan = kepulan asap lucu, manusia = kilau).
- **ARAHAN AKTING & EKSPRESI**: pasang ekspresi sebelum dialog (\`senang\`, \`marah\`, \`bingung\`, \`takut\`, \`terkejut\`, \`sedih\`, \`bangga\`, \`malu\`) agar gestur wajah & tangan hidup. Gunakan tanda baca alami untuk pengisi suara (koma, elipsis secukupnya, \`?\`, \`!\`), tanpa instruksi emosi di dalam tanda kutip.
- **KEDATANGAN & LATAR PANORAMIK**: saat karakter baru masuk menyusul, tulis arah kedatangannya (\`${sampleB} berjalan dari kanan\`, \`${sampleB} berlari panik dari kiri\`, \`${sampleB} mengendap-endap dari kiri\`, \`${sampleB} mendekati ${sampleA}\`). Latar luar ruangan mendukung pergerakan \`ke kiri\` / \`ke kanan\`.
- **DISIPLIN PROPERTI**: pakai **maksimal 1–2 properti** yang benar-benar menjadi benda jangkar/bahan lawakan.${
    isHorrorComedy
      ? '\n- **ATURAN KHUSUS HOROR APES**: Jangan cuma bilang "aku hantu seram, takut nggak?". Beri hantunya **masalah manusiawi yang receh** (salah kostum, sandal ketinggalan, tali lepas, takut kecoa, capek lembur, kuota habis)!'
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
- Dialog WAJIB memakai format: \`NamaKarakter: "Kalimat dialog"\` atau \`NamaKarakter ekspresi: "Kalimat dialog"\` (**maksimal 5–12 kata**, pendek & nendang agar tempo komedi hidup!).
- Jangan mencampur 2 properti atau 2 latar dalam 1 baris yang sama.
- Perintah \`latar: ...\`, \`musik: ...\`, \`cuaca: ...\`, dan \`shot: ...\` wajib ditulis **di baris sendiri**.

# 3. KARAKTER RESMI, WUJUD, & SIFAT (${charLines.length} TOKOH — HANYA DAFTAR INI)
*Catatan penting: Hanya tulis nama karakter di awal baris / perintah aksi jika ingin dia muncul di panggung. Nama yang hanya disebut di dalam tanda kutip dialog (\`"..."\`) aman dan tidak akan memunculkan karakter tersebut.*
${charLines.join('\n')}

# 4. LATAR BELAKANG RESMI (${BACKGROUND_PRESETS.length} LOKASI — TARUH 1 BARIS SENDIRI)
*Gunakan kata kunci tepat setelah \`latar:\` — jangan mengarang lokasi baru di luar daftar ini!*
${bgLines}

# 4B. MUSIK LATAR, CUACA, & KAMERA (TARUH 1 BARIS SENDIRI)
**Musik Latar / Suasana (${MOOD_MUSIC_LIST.length} pilihan)**:
${musicLines.join('\n')}
- Catatan: \`musik: kaget\` adalah efek kejutan pendek (*jeng!*) tanpa mematikan musik sebelumnya. Gunakan \`musik: mati\` tepat 1 baris sebelum punchline untuk momen hening *awkward*.

**Cuaca & Pencahayaan (${WEATHER_PROMPT_GUIDE.length} pilihan)**:
${weatherLines.join('\n')}

**Sudut Kamera Opsional (${SHOT_PROMPT_GUIDE.length} pilihan — taruh sebelum baris adegan)**:
${shotLines.join('\n')}

# 5. PROPERTI 2D/2.5D RESMI (${BUILTIN_PROPS.length} BENDA — JANGAN MENGARANG PROPERTI LAIN!)
*Gunakan HANYA properti resmi di bawah. Benda sehari-hari lain (misal: sandal, panci, HP, cangkir, dompet) boleh disebut dalam dialog, TAPI jangan ditulis sebagai perintah \`memegang\` / \`munculkan\`!*
- **Kendaraan (5)** — dinaiki: \`naik/datang mengendarai ... dari kiri/kanan\`, \`mengendarai ... ke kiri/kanan\`, \`turun dari ...\`; khusus \`gerobak\` hanya \`munculkan gerobak\`: ${vehicles}
- **Pegangan (9)** — \`membawa/memegang ...\`, \`taruh/lepas ...\`: ${heldItems}
- **Perabot (4)** — \`duduk di ...\`, \`berdiri dari ...\`, atau \`munculkan ...\`; khusus \`meja\` hanya \`munculkan meja\`: ${furniture}
- **Benda Panggung (4)** — \`munculkan ...\`: ${scenery}

# 6. POLA PERINTAH RESMI PARSER (1 BARIS = 1 PERINTAH)
- **Latar / musik / cuaca / kamera**: \`latar: nama_latar\`, \`musik: nama_suasana\`, \`cuaca: nama_cuaca\`, \`shot: atas|wide|medium|closeup|auto\`
- **Dialog**: \`Nama: "Kalimat"\` atau \`${sampleA} marah: "Kalimat!"\`
- **Berubah karakter (morph)** & kembali normal:
  - \`${sampleA} berubah jadi ${sampleTransformTarget}\`
  - \`${sampleA} berubah balik\` (atau \`${sampleA} kembali normal\`)
- **Kedatangan & interaksi** (opsional: \`dari kiri\` / \`dari kanan\`):
  - \`${sampleB} berjalan dari kanan\` / \`${sampleB} berlari panik dari kiri\` / \`${sampleB} mengendap-endap dari kiri\`
  - \`${sampleA} mendekati ${sampleB}\` / \`${sampleA} menjauhi ${sampleB}\` / \`${sampleA} menghadap ${sampleB}\`
- **Aksi serentak (barengan)**:
  - \`${sampleA} dan ${sampleB} berlari bareng\` / \`${sampleA} dan ${sampleB} berjalan ke kanan\`
  - \`Semua berlari panik ke kiri\` / \`Mereka kaget\`
- **Posisi & gerak latar panjang**: \`${sampleA} berjalan ke kiri\`, \`${sampleA} berlari ke kanan\`, \`${sampleA} kejar-kejaran ke kanan\`, \`${sampleA} ke tengah\`
- **Kendaraan**: \`${sampleA} datang mengendarai sepeda motor dari kiri\`, \`${sampleA} mengendarai sepeda motor ke kanan\`, \`${sampleA} turun dari sepeda motor\`
- **Perabot / Pegangan / Benda**: \`${sampleA} duduk di kursi\`, \`${sampleA} berdiri dari kursi\`, \`${sampleA} membawa banner demo "TEKS PENDEK"\`, \`${sampleA} memegang pedang\`, \`${sampleA} taruh pedang\`, \`munculkan meja\`, \`munculkan gerobak\`

# 7. GERAKAN REAKSI KOMEDI & EKSPRESI RESMI (19 EKSPRESI)
*(Prioritaskan kelompok reaksi di bawah agar gerak selalu nyambung dengan dialog — jangan mengarang gerakan di luar daftar ini!)*
${movementGroupLines}
- **Gerakan situasional** (HANYA pakai jika topik cerita secara eksplisit menyebut aktivitasnya): ${SITUATIONAL_MOVEMENTS.join(', ')}
- **Ekspresi Resmi (19)**: ${expressionGuideText}

# 8. CONTOH NASKAH — FORMULA ${formulaMeta.label.toUpperCase()}
${exampleLines}

# 9. TUGASMU SEKARANG
- **Ide / Topik Cerita**: ${topicBlock}
- **Gaya Cerita**: ${toneMeta.label} — ${toneMeta.guide}
- **Formula Komedi**: ${formulaMeta.label} — ${formulaMeta.shortHint}
- **Latar Awal Wajib (Baris 1)**: ${openingBgKeyword ? `latar: ${openingBgKeyword}` : 'pilih 1 latar paling cocok dengan cerita'}
- **Batas Lokasi**: ${maxScenes === 1 ? '1 latar saja (fokus penuh, tidak pindah lokasi)' : `maksimal ${maxScenes} latar (pindah hanya bila ada alasan jelas di dialog)`}
- **Panjang Naskah**: sekitar ${targetLines} baris — pendek, padat, saling menyahut tanpa basa-basi, dan **berhenti tepat di puncak punchline**!
- **Cek Akhir Sebelum Mengirim**:
  (1) Apakah 1 benda/masalah jangkar konsisten dari awal sampai callback akhir (zero twist nyasar)?
  (2) Apakah setiap dialog menerapkan "pantang setuju" & bebas kalimat garing/klise?
  (3) Apakah semua gerakan relevan dengan emosi dialog (tanpa gerakan akrobat random)?
  (4) Apakah \`musik: mati\` muncul 1 baris sebelum punchline?
  (5) Apakah sifat tiap tokoh terasa berbeda?
  (6) Apakah semua karakter, latar, properti, musik, cuaca, shot, ekspresi, dan gerakan hanya berasal dari daftar resmi di atas (khusus \`gerobak\` & \`meja\` hanya \`munculkan\`)?
- Langsung keluarkan naskah dalam satu blok teks polos sesuai aturan di atas tanpa penjelasan tambahan.`;
}
