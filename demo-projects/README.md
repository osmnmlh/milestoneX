# MilestoneX · Beş hackathon demo projesi

**Gerçek ekiplerin projesi değildir.** Hackathon takım isimlerinden esinlenen, ayrı MilestoneX demo konseptleridir. Kişi isimleri, takım logoları, gerçek yatırım, onay veya deploy iddiası yok. Tüm çalışma yerel Node.js prototipidir. Blockchain entegrasyon planı Monad testnet (10143); zincir üzerinde yapılmamış işlemler yapılmış gibi gösterilmez.

| Tema | Proje | Kategori | Monad bağlantısı |
|---|---|---|---|
| Better Code Crew | CodeProof | Geliştirici araçları | Commit kanıtı ve testnet receipt kontrolü |
| Co-Signer Crew | CoSig Vault | Takım finansmanı | Ayrı kasalar, çoklu yetkilendirme prototipi |
| DealHunter Collective | DealHunt Pool | Topluluk ticareti | Native MON/wei, esnek hedef ve bireysel iade modeli |
| Gradus Prime | Gradus Passport | Eğitim ve kimlik | Zincir kimliğine bağlı belge özeti, iptal modeli |
| TriNadia | TriLane | Monad altyapı | Bağımsız işlem adayları, ayrı gönderici/target, gas planı |

## Finansman ve demo akışı

Her proje 0.1 test MON hedefli, üç milestone: hedefler 0.02/0.04/0.04 MON, minimum onaylanan miktarlar 0.012/0.024/0.024 MON (%60). Beş hedef toplam 0.5 test MON, gas ayrıca. Bunlar D46 örnekleri, uygulama üst sınırı değil. 2 saat funding, +3/+5/+7 saat submission, 120 saniye review demo default; gerçek kayıt için sözleşme zamanı ve durumu zincirden okunmalı. Bir projede iki yatırımcı örneği: her biri 0.05 test MON, milestone tutarları 0.01/0.02/0.02, 500 sabit testnet hak birimi kişi başı (5%); toplam 1.000/10.000 birim. Kabul edilen gerçek teklif ve ödemeler haricinde hak verilmez. Bankacılık, gerçek pay veya kâr vaadi yok.

Örnek ilk faz: A ve B ayrı ayrı onaylar, tek kişinin 0.01 MON katkısı 0.012 minimumu karşılamaz. İkisi onayladığında toplam 0.02 oluşur ve yalnız onaylı tutarlar ödenebilir. Sonraki milestone reddi kalan fonları koruyan akışı göstermek için uygun. AI tavsiye niteliğinde; ödeme yetkisi yok.

## Frontend ve operatör verisi

catalog.json içerisinde her projenin açıklaması, hedef kitlesi, kategori, demo senaryosu, Monad bağlantısı, exact wei değerleri, deadline offsetleri, örnek hak anlaşması, 3 milestone kriteri ve kanıt dosyaları mevcut. Bunlar **demo konsepti** metadatasıdır; UI'da zincirden gelen mevcut escrow ve bakiyenin yerine kullanılmaz. Gerçek adresler Deploy.s.sol/operatör deploy çıktısından eklenir. Takım isimleri tema olarak etiketlenmeli, ekiplerin gerçek projeleri veya onayı gibi sunulmamalı.

Projeler sayfası (`/projeler`) deploy olmadan beş demo konseptini gösterir. `/projeler/demo/<id>` rotalarında kriterler, örnek MON hedefleri ve gerçek public commit kanıtları vardır. Katalog salt okunurdur; yatırım işlemleri sadece ayrı zincir kampanyalarından başlatılır. Göktuğ gerçek v1 factory adresini ilettiğinde `apps/web/.env.local` içindeki `NEXT_PUBLIC_FACTORY` değerini ayarlayın ve web uygulamasını yeniden başlatın. Native MON zincir listeleme v1 web entegrasyonu (#44) üzerinden yapılır.

## Public gerçek commit kanıtları

Public kaynak deposu: https://github.com/osmnmlh/milestonex-demo-project

Her milestone için kaynak kod ve ilgili test dosyası ayrı gerçek Git commit'ine yayımlandı. catalog.json içindeki tam SHA bağlantıları ve criteria/ klasöründeki operatör kriter JSON'ları doğrudan kullanılabilir. Public repo yalnız demo kaynakları içerir; private repo geçmişi ve anahtarlar aktarılmadı.

Tekrar doğrulama:

    npm test
    npm run catalog
    node verify-public.mjs catalog.json exported/verified-catalog.json

Başka bir public mirror gerekirse export-evidence.mjs bağımsız yerel Git geçmişi ile 15 commit üretir. Mirror çıktısı ancak gerçekten push edildikten sonra kullanılabilir. Testlerin yazılmış olması Gemini'nin gerçekten çalıştığını doğrulayabileceği anlamına gelmez.

## Demo deployment (Göktuğ ve operatör)

Beş kampanya için gerçek v1 factory üzerinde createProject kullanılmalı; konfigurasyon katalogdaki target/minimum/review ve gerçek kurucu/reporter adresleriyle hazırlanmalı. Mevcut deploy script'i iki kampanya kurduğundan 5'inin gerçekten görünmesi için diğer üç kampanyayı da ekip testnet üzerinde oluşturmalı. Factory deploy edilmeden önce mümkünse `DEMO_NAME_A='CodeProof · Better Code Crew (Demo)'` ve `DEMO_NAME_B='CoSig Vault · Co-Signer Crew (Demo)'` kullanın. Mevcut factory için kalan konseptlere ait gerçek calldata planını, founder ve varsa ayrı reporter adresiyle hazırlayın:

    cd apps/web
    npm ci
    node scripts/prepare-demo-seed.mjs FACTORY_ADDRESS FOUNDER_ADDRESS REPORTER_ADDRESS

Reporter yoksa son argümanı çıkarın. Bu komut yalnızca Monad testnet'i (10143) okur, aynı kurucuya ait tam demo isimlerini atlar ve her yeni createProject çağrısını simüle eder; işlem göndermez. Operatör çıktısındaki cast komutunu contracts dizininde founder keystore ile imzalar, her onaydan sonra planı yeniden çalıştırır. Sadece gas ödenir; otomatik yatırım yok. Zincir adresleri makbuzdan doğrulanır. Göktuğ deploy etmeden canlı zincir simülasyonu doğrulanamaz. Beş kampanyayı finanse etmek zorunlu değil; sadece çekimde kullanılacakları fonlayarak gas ve MON tasarrufu yapılabilir.

Her milestone açıldığında gerçek public commit URL'si ile submitMilestone çağrılır. Operatör backend klasöründe doğru factory/escrow ve criteria dosyasıyla çalıştırır:

    node --env-file=.env publish-review.mjs ESCROW_ADDRESS PHASE_INDEX /path/to/project-phase-N.json

Rapor eşleşen commit ve milestone için frontend'deki ReviewNotice ile görünür. Reviewer wallet opsiyonel olarak rapor digest'ini zincire kaydeder. UI, rapor, demo ve zincir durumu arasında fark varsa "henüz deploy edilmedi" veya "AI kanıtı mevcut değil" gösterir. Mock yatırımcılar yalnızca açıkça işaretlenmiş demo simülasyonu olabilir.
