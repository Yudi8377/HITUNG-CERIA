'use strict';
// Explicit opt-in public review only. Never copies internal dashboards/Auth configuration.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function build(output=path.join(root,'_site','eksplorasi')){fs.mkdirSync(output,{recursive:true});for(const [src,dest]of [['Tujuh-Modul-Eksplorasi.html','index.html'],['Kurikulum-dan-Laporan.html','laporan.html'],['Form-Enterprise.html','operasional.html']]){let html=fs.readFileSync(path.join(root,'preview-offline',src),'utf8');html=html.replace(/href="(?:index\.html(?:\?[^" ]*)?|\?role=[^" ]*)"/g,'href="index.html"').replaceAll('href="Kurikulum-dan-Laporan.html"','href="laporan.html"').replaceAll('href="Tujuh-Modul-Eksplorasi.html"','href="index.html"');html=html.replaceAll('Form-Enterprise.html', 'operasional.html');html=html.replaceAll('explorers.html?module=','index.html?module=');html=html.replace('← Dashboard','← Ruang eksplorasi').replace('← Katalog pengembang','← Ruang eksplorasi');fs.writeFileSync(path.join(output,dest),html);}return output;}
if(require.main===module)console.log(build());module.exports={build};
