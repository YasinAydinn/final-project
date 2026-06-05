# Pattern Scanner: Bitirme Projesi Raporu Cevapları

**1. Projenin temel amacı nedir ve hangi problemi çözmektedir?**
Pattern Scanner, kripto para piyasalarındaki fiyat hareketlerini (mum verilerini) otomatik olarak tarayarak yatırımcıların manuel grafik analizi yapma yükünü ortadan kaldıran bir araçtır. Temel amacı, çeşitli kripto paralar (örneğin BTC/USDT) üzerinde, belirli zaman dilimlerinde (örn. 4 saatlik) oluşan teknik analiz formasyonlarını (Doji, Hammer, Bullish Engulfing vb.) tespit etmektir. Piyasaları 7/24 izleme zorluğunu çözerek, potansiyel alım-satım sinyallerini kullanıcılara hızlı, otomatik ve yapılandırılmış bir şekilde sunar.

**2. Sistem mimarisi (System Architecture) nasıl tasarlandı?**
Sistem, modern bir Full-Stack mimarisi ile tasarlanmıştır. Backend tarafında Node.js ve Express.js kullanılarak bir REST API oluşturulmuştur. Veri çekme işlemleri için `ccxt` kütüphanesi ile Binance Public API'si üzerinden veri akışı sağlanır. Veritabanı işlemleri Prisma ORM kullanılarak SQLite üzerinde yönetilmektedir. Frontend tarafında ise Vite, React ve TailwindCSS kullanılarak hızlı ve modern bir kullanıcı arayüzü inşa edilmiş, grafik gösterimleri için `lightweight-charts` tercih edilmiştir. Backend, arka planda belirli aralıklarla (daemon benzeri bir döngü ile) verileri çeker, analiz eder ve veritabanına kaydeder; Frontend ise bu sonuçları tüketerek kullanıcıya dinamik olarak yansıtır.

**3. Veritabanı şeması (Database Schema) neleri içermektedir?**
Veritabanı şeması, Prisma ORM ile yönetilen ve optimize edilmiş bir `Signal` modeline dayanmaktadır. Bu tablo; tespit edilen formasyonun hangi kripto paraya ait olduğunu (`symbol`), grafiğin periyodunu (`timeframe`), tespit edilen formasyonun adını (`pattern`), mumun kapanış zaman damgasını (`timestamp`) ve sisteme kayıt zamanını (`createdAt`) tutar. Aynı zamanda, mükerrer veri kaydını engellemek amacıyla `[symbol, timeframe, pattern, timestamp]` alanlarından oluşan bileşik (composite) eşsiz bir indeks tanımlanmıştır.

**4. Backend (Node.js & Prisma) tarafında hangi temel işlevler (API uç noktaları veya servisler) geliştirildi?**
Backend mimarisinde dört temel modül bulunmaktadır:
- **Data Fetcher (`binanceFetcher.ts`):** Binance üzerinden `ccxt` ile asenkron olarak son OHLCV mum verilerini çeker ve rate-limit sorunlarını önlemek için yapılandırılmış bir bekleme (delay) mekanizması barındırır.
- **Analyzer (`scanner.ts`):** Çekilen mum verilerini tarayarak Doji, Hammer, Bullish Engulfing gibi formasyonları tespit eden algoritmaları çalıştırır. (Yanlış sinyalleri önlemek için sadece kapanmış mumları dikkate alır).
- **Database Servisleri (`db` modülü):** Prisma aracılığıyla tespit edilen sinyallerin veritabanına sorunsuzca kaydedilmesini ve listelenmesini sağlar.
- **REST API (`server.ts`):** Frontend uygulamasının erişimi için sinyal verilerini dışa sunan `/api/signals` GET uç noktasını (endpoint) barındırır.

**5. Kullanıcı Arayüzü (Frontend) tasarımında hangi prensiplere dikkat edildi ve hangi özellikler sunuluyor?**
Kullanıcı arayüzü (UI), temiz ve finansal bir gösterge paneli (dashboard) prensibiyle tasarlanmıştır.
- **Bölünmüş Ekran Tasarımı:** Sol tarafta dinamik olarak güncellenen "Sinyal Akışı" paneli, sağ tarafta ise o an seçili sinyalin bağlamını interaktif bir mum grafiği ile gösteren "Grafik Alanı" yer alır.
- **Dinamik Geri Bildirim:** Arka planda yeni bir sinyal tespit edildiğinde, kullanıcının dikkatini çekmek amacıyla sesli uyarılar ve tarayıcı masaüstü bildirimleri (desktop notifications) devreye girer.
- **Tema ve Görsellik:** CSS değişkenleri ve Tailwind yardımıyla modern bir renk paleti (Bull/Bear durumlarına özel renkler) kullanılmış ve TradingView benzeri profesyonel çizim yetenekleri `lightweight-charts` ile entegre edilmiştir.

**6. Projenin geliştirilme sürecinde karşılaşılan en büyük teknik zorluk neydi ve nasıl aşıldı?**
Projedeki en büyük teknik zorluk, onlarca farklı kripto paranın verisinin Binance Public API'sinden asenkron ve hızlı bir şekilde çekilmesi sırasında karşılaşılan **Rate Limit (İstek Sınırı)** kısıtlamalarıydı. Fazla istek gönderimi uygulamanın IP engellemesine veya hata vermesine yol açıyordu. Bu zorluk, veri çekici (fetcher) mekanizmasına **hata izolasyonu** (bir coindeki hatanın tüm döngüyü bozmasını engelleme) ve her bir istek arasına güvenlik tamponu görevi gören **mikro gecikmeler (REQUEST_DELAY_MS)** eklenerek aşıldı. Diğer bir zorluk ise aynı patternlerin veritabanına birden fazla kez yazılmasıydı; bu da Prisma'da kurulan bileşik benzersiz anahtarlar ile sorunsuz şekilde çözüldü.

**7. Gelecekte projeye eklenebilecek olası özellikler (Future Work) nelerdir?**
- **WebSockets Entegrasyonu:** Şu anki sürekli sorgulama (polling) mantığı yerine, verilerin WebSocket üzerinden akışının sağlanması ve tespitlerin gecikmesiz olarak arayüze iletilmesi.
- **Gelişmiş İndikatörler ve Çoklu Zaman Dilimi:** Sadece tekli mum formasyonlarının değil, MACD, RSI, Fibonacci seviyeleri gibi teknik indikatörlerin analizlere dahil edilmesi ve 15m, 1h, 1D gibi çoklu zaman dilimi taramalarının gerçekleştirilmesi.
- **Makine Öğrenmesi (AI) Modelleri:** Tespit edilen formasyonların başarı oranlarını analiz eden ve geçmiş verilere dayanarak "güvenilirlik skoru" hesaplayan yapay zeka destekli bir tahmin algoritmasının eklenmesi.
- **Kişiselleştirme:** Kullanıcıların kendi portföylerine ait favori coinlerini, sinyal almak istedikleri zaman dilimlerini ve bildirim kanallarını (Telegram/Discord bot vb.) özelleştirebilecekleri bir profil sistemi.
