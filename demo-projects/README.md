# MilestoneX · Beş hackathon demo projesi

**Gerçek ekiplerin projesi değildir.** Hackathon takım isimlerinden esinlenen, ayrı MilestoneX demo konseptleridir. Kişi isimleri, takım logoları, gerçek yatırım, onay veya deploy iddiası yok. Tüm çalışma yerel Node.js prototipidir. Blockchain entegrasyon planı Monad testnet (10143); zincir üzerinde yapılmamış işlemler yapılmış gibi gösterilmez.

| Tema | Proje | Kategori | Monad bağlantısı |
|---|---|---|---|
| Better Code Claude | CodeProof | Geliştirici araçları | Commit kanıtı ve testnet receipt kontrolü |
| Co-Signers | CoSig Vault | Takım finansmanı | Ayrı kasalar, çoklu yetkilendirme prototipi |
| DealHunt Collective | DealHunt Pool | Topluluk ticareti | Native MON/wei, esnek hedef ve bireysel iade modeli |
| Gradus Primus | Gradus Passport | Eğitim ve kimlik | Zincir kimliğine bağlı belge özeti, iptal modeli |
| Tri-Nad | TriLane | Monad altyapı | Bağımsız işlem adayları, ayrı gönderici/target, gas planı |

## Finansman ve demo akışı

Her proje 0.1 test MON hedefli, üç milestone: hedefler 0.02/0.04/0.04 MON, minimum onaylanan miktarlar 0.012/0.024/0.024 MON (%60). Beş hedef toplam 0.5 test MON, gas ayrıca. Bunlar D46 örnekleri, uygulama üst sınırı değil. 2 saat funding, +3/+5/+7 saat submission, 120 saniye review demo default; gerçek kayıt için sözleşme zamanı ve durumu zincirden okunmalı. Bir projede iki yatırımcı örneği: her biri 0.05 test MON, milestone tutarları 0.01/0.02/0.02, 500 sabit testnet hak birimi kişi başı (5%); toplam 1.000/10.000 birim. Kabul edilen gerçek teklif ve ödemeler haricinde hak verilmez. Bankacılık, gerçek pay veya kâr vaadi yok.

Örnek ilk faz: A ve B ayrı ayrı onaylar, tek kişinin 0.01 MON katkısı 0.012 minimumu karşılamaz. İkisi onayladığında toplam 0.02 oluşur ve yalnız onaylı tutarlar ödenebilir. Sonraki milestone reddi kalan fonları koruyan akışı göstermek için uygun. AI tavsiye niteliğinde; ödeme yetkisi yok.

## Frontend ve operatör verisi

catalog.json içerisinde her projenin açıklaması, hedef kitlesi, kategori, demo senaryosu, Monad bağlantısı, exact wei değerleri, deadline offsetleri, örnek hak anlaşması, 3 milestone kriteri ve kanıt dosyaları mevcut. Bunlar **demo konsepti** metadatasıdır; UI'da zincirden gelen mevcut escrow ve bakiyenin yerine kullanılmaz. Gerçek adresler Deploy.s.sol/operatör deploy çıktısından eklenir. Takım isimleri tema olarak etiketlenmeli, ekiplerin gerçek projeleri veya onayı gibi sunulmamalı.

## Public gerçek commit kanıtları

Public kaynak deposu: https://github.com/osmnmlh/milestonex-demo-project

Her milestone için kaynak kod ve ilgili test dosyası ayrı gerçek Git commit'ine yayımlandı. catalog.json içindeki tam SHA bağlantıları ve criteria/ klasöründeki operatör kriter JSON'ları doğrudan kullanılabilir. Public repo yalnız demo kaynakları içerir; private repo geçmişi ve anahtarlar aktarılmadı.

Tekrar doğrulama:

    npm test
    npm run catalog
    node verify-public.mjs catalog.json exported/verified-catalog.json

Başka bir public mirror gerekirse export-evidence.mjs bağımsız yerel Git geçmişi ile 15 commit üretir. Mirror çıktısı ancak gerçekten push edildikten sonra kullanılabilir. Testlerin yazılmış olması Gemini'nin gerçekten çalıştığını doğrulayabileceği anlamına gelmez.

## Demo deployment (Göktuğ ve operatör)

Beş kampanya için gerçek v1 factory üzerinde createProject kullanılmalı; konfigurasyon katalogdaki target/minimum/review ve gerçek kurucu/reporter adresleriyle hazırlanmalı. Mevcut deploy script'i iki kampanya kurduğundan 5'inin gerçekten görünmesi için diğer üç kampanyayı da ekip testnet üzerinde oluşturmalı. Bu klasör hiçbir deploy veya zincir yazması yapmaz. Beş kampanyayı finanse etmek zorunlu değil; sadece çekimde kullanılacakları fonlayarak gas ve MON tasarrufu yapılabilir.

Her milestone açıldığında gerçek public commit URL'si ile submitMilestone çağrılır. Operatör backend klasöründe doğru factory/escrow ve criteria dosyasıyla çalıştırır:

    node --env-file=.env publish-review.mjs ESCROW_ADDRESS PHASE_INDEX /path/to/project-phase-N.json

Rapor eşleşen commit ve milestone için frontend'deki ReviewNotice ile görünür. Reviewer wallet opsiyonel olarak rapor digest'ini zincire kaydeder. UI, rapor, demo ve zincir durumu arasında fark varsa "henüz deploy edilmedi" veya "AI kanıtı mevcut değil" gösterir. Mock yatırımcılar yalnızca açıkça işaretlenmiş demo simülasyonu olabilir.
