/* Exact story translation coverage, never count a fallback as a translation. */
const fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const file of ['app/js/learning-language.js','app/js/cerita.js',...fs.readdirSync('app/js/cerita-terjemahan').filter(file=>file.endsWith('.js')).map(file=>'app/js/cerita-terjemahan/'+file),'app/js/cerita-language.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
const root=context.window,langs=root.HCLearningLanguage.LANGUAGES,stories=root.HC_CERITA;
let count=0;
const lines=stories.map(story=>{
 const cells=langs.map(({code})=>{const entry=root.HCStoryLanguage.translation(story,code);if(entry && code!=='id')count++;return entry?'✓':'—';});
 return '| '+story.judul+' | '+story.halaman.length+' | '+cells.join(' | ')+' |';
});
const expected=stories.length*(langs.length-1);
fs.writeFileSync('docs/STATUS-TERJEMAHAN-CERITA.md',`# Status terjemahan Cerita Rakyat Nusantara

Status: ${count===expected?'LENGKAP':'BELUM SELESAI'} — ${count}/${expected} pasangan cerita/bahasa tambahan tersedia. Tanda — berarti belum diterjemahkan, bukan teks Indonesia yang dianggap terjemahan.

| Cerita | Halaman | ${langs.map(x=>x.code).join(' | ')} |
|---|---|${langs.map(()=>'---').join('|')}|
${lines.join('\n')}

Jumlah halaman sumber: ${stories.reduce((n,s)=>n+s.halaman.length,0)}. Teks Indonesia dan ilustrasi asli tidak diubah.

Bahasa dimulai dari preferensi beranda; pemilih di rak dan pembaca hanya mengubah sesi lokal. Bahasa Arab menggunakan RTL. Terjemahan harus memiliki judul, pesan moral, dan jumlah paragraf/halaman yang sama dengan sumber agar dianggap tersedia.

Narasi Indonesia memakai MP3 asli per halaman. Bahasa Arab memiliki 222 MP3 lokal untuk 17 cerita (sampul dan 205 halaman); pemutaran tidak membutuhkan paket suara Arab di perangkat. Audio menggunakan model akustik neural VITS/Piper Kareem medium (bukan gelombang suara robotik eSpeak NG); fonemisasi memakai kamus eSpeak sebagai bagian pipeline, bukan suara akhirnya. Berkas memakai jalur ar-neural-v1 untuk menghindari cache suara lama. Pelafalan belum ditinjau dengar oleh penutur asli. Manifest SHA-256 mengikat setiap audio ke teks yang dibaca. Bahasa tambahan lain memakai suara perangkat yang locale-nya cocok; tidak diam-diam memakai narasi Indonesia. Jika audio gagal dan suara yang cocok tidak tersedia, modul menampilkan pemberitahuan.

Cerita tanpa terjemahan tetap dapat dibaca dalam bahasa Indonesia dengan pemberitahuan eksplisit; narasinya dinonaktifkan saat pilihan bahasa berbeda agar tidak memberi kesan sudah diterjemahkan.

Pengujian otomatis memeriksa struktur dan perilaku, bukan pengganti peninjauan kualitas bahasa oleh penutur asli. ${stories.filter(story=>langs.some(({code})=>!root.HCStoryLanguage.translation(story,code))).length} cerita masih membutuhkan terjemahan lengkap.
`);
console.log(`Story translations: ${count}/${expected} additional story/language pairs. ${count===expected?'Complete.':'INCOMPLETE.'}`);
